package com.partuni.application.student;

import com.jayway.jsonpath.JsonPath;
import com.partuni.support.Pdfs;
import com.partuni.support.PostgresIT;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.ResultActions;

import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.*;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** UC09 Apply for job, following the A16 check order. */
class ApplicationControllerIT extends PostgresIT {

    @Autowired
    JdbcTemplate jdbc;
    @Autowired
    ApplicationService applicationService;

    private String recruiter;
    private String student;
    private UUID studentId;
    private String job;
    private String cv;

    @BeforeEach
    void setUp() throws Exception {
        recruiter = newToken("RECRUITER");
        mvc.perform(put("/recruiter/company").header("Authorization", bearer(recruiter))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("name", "The Coffee House", "description", "Cafe", "city", "Ho Chi Minh City",
                                "contactEmail", "hr@tch.test")))
                .andExpect(status().isOk());
        job = publishedJob();

        String email = uniqueEmail("applicant");
        register("Nguyen Van An", email, PASSWORD, "STUDENT");
        student = login(email, PASSWORD);
        studentId = jdbc.queryForObject("select account_id from account where email = ?", UUID.class, email);
        cv = uploadCv(student);
    }

    private String publishedJob() throws Exception {
        String body = json("title", "Barista", "description", "Make coffee", "skills", raw("[\"Coffee\"]"),
                "city", "Ho Chi Minh City", "employmentType", "PART_TIME", "workArrangement", "ON_SITE",
                "schedule", "Weekends",
                "deadline", Instant.now().plus(Duration.ofDays(7)).truncatedTo(ChronoUnit.MINUTES).toString());
        String created = mvc.perform(post("/recruiter/jobs").header("Authorization", bearer(recruiter))
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(created, "$.id");
        mvc.perform(post("/recruiter/jobs/" + id + "/publish").header("Authorization", bearer(recruiter)))
                .andExpect(status().isOk());
        return id;
    }

    private String uploadCv(String token) throws Exception {
        String body = mvc.perform(multipart("/cvs").file(new MockMultipartFile("file", "cv.pdf", "application/pdf", Pdfs.valid()))
                        .header("Authorization", bearer(token)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    private ResultActions apply(String token, String jobId, String body) throws Exception {
        return mvc.perform(post("/jobs/" + jobId + "/applications").header("Authorization", bearer(token))
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions applyWith(String cvId) throws Exception {
        return apply(student, job, json("cvVersionId", cvId, "coverNote", "I love coffee"));
    }

    private void closeJob(String jobId) throws Exception {
        mvc.perform(post("/recruiter/jobs/" + jobId + "/close").header("Authorization", bearer(recruiter)))
                .andExpect(status().isOk());
    }

    @Test
    void apply201PendingWithSnapshotAndHistory() throws Exception {
        String body = applyWith(cv)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.applicationId").isNotEmpty())
                .andExpect(jsonPath("$.jobId").value(job))
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.submittedAt").isNotEmpty())
                .andReturn().getResponse().getContentAsString();
        UUID applicationId = UUID.fromString(JsonPath.read(body, "$.applicationId"));

        var app = jdbc.queryForMap("select student_account_id, submitted_cv_version_id, status from application "
                + "where application_id = ?", applicationId);
        assertThat(app.get("student_account_id")).isEqualTo(studentId);
        assertThat(app.get("submitted_cv_version_id")).isEqualTo(UUID.fromString(cv));

        var info = jdbc.queryForMap("select profile_snapshot::text as profile, portfolio_snapshot::text as portfolio, "
                + "cover_note from submitted_information where application_id = ?", applicationId);
        assertThat((String) info.get("profile")).contains("Nguyen Van An");
        assertThat((String) info.get("portfolio")).isEqualTo("[]");
        assertThat(info.get("cover_note")).isEqualTo("I love coffee");

        var history = jdbc.queryForList("select actor_account_id, status_from, status_to from application_status_history "
                + "where application_id = ?", applicationId);
        assertThat(history).hasSize(1);
        assertThat(history.get(0).get("actor_account_id")).isEqualTo(studentId);
        assertThat(history.get(0).get("status_from")).isNull();
        assertThat(history.get(0).get("status_to")).isEqualTo("PENDING");
    }

    @Test
    void portfolioLinksAreSnapshotted() throws Exception {
        jdbc.update("insert into portfolio_link (portfolio_link_id, student_account_id, label, url, created_at) "
                + "values (?, ?, 'GitHub', 'https://github.com/an', now())", UUID.randomUUID(), studentId);
        String body = applyWith(cv).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();

        String portfolio = jdbc.queryForObject("select portfolio_snapshot::text from submitted_information "
                + "where application_id = ?", String.class, UUID.fromString(JsonPath.read(body, "$.applicationId")));
        assertThat(portfolio).contains("GitHub").contains("https://github.com/an");
    }

    @Test
    void coverNoteIsOptional() throws Exception {
        apply(student, job, json("cvVersionId", cv)).andExpect(status().isCreated());
    }

    @Test
    void applyTwiceReturns200Same() throws Exception {
        String first = JsonPath.read(applyWith(cv).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.applicationId");
        applyWith(cv)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.applicationId").value(first));
        assertThat(countApplications()).isEqualTo(1);
    }

    @Test
    void applyAfterJobClosedButAlreadyApplied200() throws Exception {
        String first = JsonPath.read(applyWith(cv).andReturn().getResponse().getContentAsString(), "$.applicationId");
        closeJob(job);
        applyWith(cv).andExpect(status().isOk()).andExpect(jsonPath("$.applicationId").value(first));
    }

    @Test
    void existingApplicationWinsOverArchivedCv() throws Exception {
        applyWith(cv).andExpect(status().isCreated());
        mvc.perform(delete("/cvs/" + cv).header("Authorization", bearer(student))).andExpect(status().isNoContent());
        applyWith(cv).andExpect(status().isOk());
    }

    @Test
    void emptyBodyKeepsTheCheckOrder() throws Exception {
        mvc.perform(post("/jobs/" + UUID.randomUUID() + "/applications").header("Authorization", bearer(student)))
                .andExpect(status().isNotFound());
        applyWith(cv).andExpect(status().isCreated());
        mvc.perform(post("/jobs/" + job + "/applications").header("Authorization", bearer(student)))
                .andExpect(status().isOk());
    }

    @Test
    void unknownJob404() throws Exception {
        apply(student, UUID.randomUUID().toString(), json("cvVersionId", cv)).andExpect(status().isNotFound());
    }

    @Test
    void closedJob409() throws Exception {
        closeJob(job);
        applyWith(cv).andExpect(status().isConflict()).andExpect(jsonPath("$.message").isNotEmpty());
    }

    @Test
    void expiredJob409() throws Exception {
        jdbc.update("update job_posting set deadline_at = now() - interval '1 minute' where job_id = ?", UUID.fromString(job));
        applyWith(cv).andExpect(status().isConflict());
    }

    @Test
    void jobCheckComesBeforeCvCheck() throws Exception {
        closeJob(job);
        applyWith(UUID.randomUUID().toString()).andExpect(status().isConflict());
    }

    @Test
    void othersCv404() throws Exception {
        String othersCv = uploadCv(newToken("STUDENT"));
        applyWith(othersCv).andExpect(status().isNotFound());
        applyWith(UUID.randomUUID().toString()).andExpect(status().isNotFound());
    }

    @Test
    void missingCv400() throws Exception {
        apply(student, job, json("coverNote", "hi")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.cvVersionId").isNotEmpty());
    }

    @Test
    void archivedCv400() throws Exception {
        mvc.perform(delete("/cvs/" + cv).header("Authorization", bearer(student))).andExpect(status().isNoContent());
        applyWith(cv).andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields.cvVersionId").isNotEmpty());
    }

    @Test
    void coverNoteLimitIs1000Chars() throws Exception {
        apply(student, job, json("cvVersionId", cv, "coverNote", "x".repeat(1001)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.coverNote").isNotEmpty());
        apply(student, job, json("cvVersionId", cv, "coverNote", "x".repeat(1000))).andExpect(status().isCreated());
    }

    @Test
    void profileMissingName400() throws Exception {
        jdbc.update("update student_profile set full_name = null where student_account_id = ?", studentId);
        applyWith(cv).andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").isNotEmpty());
        assertThat(countApplications()).isZero();
    }

    @Test
    void profileInvalidEmail400() throws Exception {
        jdbc.update("update student_profile set contact_email = 'nope' where student_account_id = ?", studentId);
        applyWith(cv).andExpect(status().isBadRequest());
    }

    @Test
    void recruiterCannotApply403() throws Exception {
        apply(recruiter, job, json("cvVersionId", cv)).andExpect(status().isForbidden());
    }

    @Test
    void concurrentApplyCreatesOneRow() throws Exception {
        ApplyRequest request = new ApplyRequest(UUID.fromString(cv), null);
        int threads = 4;
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<ApplyResult>> results = new ArrayList<>();
        for (int i = 0; i < threads; i++) {
            results.add(pool.submit(() -> {
                start.await();
                return applicationService.apply(studentId, UUID.fromString(job), request);
            }));
        }
        start.countDown();
        List<UUID> ids = new ArrayList<>();
        int created = 0;
        for (Future<ApplyResult> f : results) {
            ApplyResult r = f.get(30, TimeUnit.SECONDS);
            ids.add(r.application().applicationId());
            if (r.created()) created++;
        }
        pool.shutdown();

        assertThat(countApplications()).isEqualTo(1);
        assertThat(created).isEqualTo(1);
        assertThat(ids).containsOnly(ids.get(0));
    }

    @Test
    void getOwnApplication200() throws Exception {
        String id = JsonPath.read(applyWith(cv).andReturn().getResponse().getContentAsString(), "$.applicationId");
        mvc.perform(get("/applications/" + id).header("Authorization", bearer(student)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.applicationId").value(id))
                .andExpect(jsonPath("$.jobId").value(job))
                .andExpect(jsonPath("$.jobTitle").value("Barista"))
                .andExpect(jsonPath("$.companyName").value("The Coffee House"))
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.submittedAt").isNotEmpty())
                .andExpect(jsonPath("$.cvVersionId").value(cv))
                .andExpect(jsonPath("$.coverNote").value("I love coffee"));
    }

    @Test
    void getOthers404() throws Exception {
        String id = JsonPath.read(applyWith(cv).andReturn().getResponse().getContentAsString(), "$.applicationId");
        mvc.perform(get("/applications/" + id).header("Authorization", bearer(newToken("STUDENT"))))
                .andExpect(status().isNotFound());
        mvc.perform(get("/applications/" + UUID.randomUUID()).header("Authorization", bearer(student)))
                .andExpect(status().isNotFound());
    }

    @Test
    void jobDetailShowsMyApplicationId() throws Exception {
        String id = JsonPath.read(applyWith(cv).andReturn().getResponse().getContentAsString(), "$.applicationId");
        mvc.perform(get("/jobs/" + job).header("Authorization", bearer(student)))
                .andExpect(jsonPath("$.myApplicationId").value(id));
        mvc.perform(get("/jobs/" + job).header("Authorization", bearer(newToken("STUDENT"))))
                .andExpect(jsonPath("$.myApplicationId").isEmpty());
    }

    @Test
    void recruiterListCountsApplications() throws Exception {
        applyWith(cv).andExpect(status().isCreated());
        mvc.perform(get("/recruiter/jobs").header("Authorization", bearer(recruiter)))
                .andExpect(jsonPath("$[?(@.id == '" + job + "')].applicationCount").value(1));
    }

    private int countApplications() {
        return jdbc.queryForObject("select count(*) from application where student_account_id = ? and job_id = ?",
                Integer.class, studentId, UUID.fromString(job));
    }
}
