package com.partuni.admin;

import com.jayway.jsonpath.JsonPath;
import com.partuni.support.FlowIT;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** UC18 Moderate job postings (api.md, plan task 7). */
class AdminJobControllerIT extends FlowIT {

    private User admin;
    private User recruiter;
    private User student;
    private String jobId;
    private String companyName;

    @BeforeEach
    void setUp() throws Exception {
        admin = newAdmin();
        companyName = "Moderated Cafe " + UUID.randomUUID().toString().substring(0, 6);
        recruiter = recruiterWithCompany(companyName);
        student = newUser("Student One", "STUDENT");
        jobId = publishedJob(recruiter, "Barista " + UUID.randomUUID().toString().substring(0, 6));
    }

    private long version(String id) throws Exception {
        String body = mvc.perform(get("/admin/jobs/" + id).header("Authorization", admin.auth()))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(body, "$.version")).longValue();
    }

    private ResultActions hide(String id, String body) throws Exception {
        return mvc.perform(post("/admin/jobs/" + id + "/hide").header("Authorization", admin.auth())
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions restore(String id, String body) throws Exception {
        return mvc.perform(post("/admin/jobs/" + id + "/restore").header("Authorization", admin.auth())
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private String hideBody(long version) {
        return json("category", "FRAUD", "note", "Asks for a deposit", "version", version);
    }

    private ResultActions studentList() throws Exception {
        return mvc.perform(get("/jobs").header("Authorization", student.auth()));
    }

    @Test
    void nonAdminsAre403() throws Exception {
        mvc.perform(get("/admin/jobs").header("Authorization", student.auth())).andExpect(status().isForbidden());
        mvc.perform(get("/admin/jobs").header("Authorization", recruiter.auth())).andExpect(status().isForbidden());
        mvc.perform(post("/admin/jobs/" + jobId + "/hide").header("Authorization", recruiter.auth())
                .contentType(MediaType.APPLICATION_JSON).content(hideBody(0))).andExpect(status().isForbidden());
        mvc.perform(get("/admin/jobs")).andExpect(status().isUnauthorized());
    }

    @Test
    void listShowsPublishedJobsFiltersAndSkipsDrafts() throws Exception {
        String draft = JsonPath.read(mvc.perform(post("/recruiter/jobs").header("Authorization", recruiter.auth())
                .contentType(MediaType.APPLICATION_JSON).content(json("title", "Only a draft")))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(), "$.id");
        mvc.perform(get("/admin/jobs?keyword=" + companyName.toLowerCase()).header("Authorization", admin.auth()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == '" + jobId + "')].visibility").value("VISIBLE"))
                .andExpect(jsonPath("$[?(@.id == '" + jobId + "')].companyName").value(hasItem(companyName)))
                .andExpect(jsonPath("$[?(@.id == '" + draft + "')]").isEmpty());
        mvc.perform(get("/admin/jobs?visibility=HIDDEN&keyword=" + companyName.toLowerCase()).header("Authorization", admin.auth()))
                .andExpect(jsonPath("$").isEmpty());
        mvc.perform(get("/admin/jobs?visibility=SECRET").header("Authorization", admin.auth()))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/admin/jobs/" + draft).header("Authorization", admin.auth())).andExpect(status().isNotFound());
        mvc.perform(get("/admin/jobs/" + UUID.randomUUID()).header("Authorization", admin.auth()))
                .andExpect(status().isNotFound());
    }

    @Test
    void hidingRemovesTheJobFromStudentSearch() throws Exception {
        studentList().andExpect(jsonPath("$[?(@.id == '" + jobId + "')]").isNotEmpty());

        hide(jobId, hideBody(version(jobId))).andExpect(status().isOk())
                .andExpect(jsonPath("$.visibility").value("HIDDEN"))
                .andExpect(jsonPath("$.history[0].action").value("HIDE"))
                .andExpect(jsonPath("$.history[0].reason").value(containsString("Asks for a deposit")))
                .andExpect(jsonPath("$.history[0].adminEmail").value(admin.email()));

        studentList().andExpect(jsonPath("$[?(@.id == '" + jobId + "')]").isEmpty());
        mvc.perform(get("/admin/jobs?visibility=HIDDEN&keyword=" + companyName.toLowerCase()).header("Authorization", admin.auth()))
                .andExpect(jsonPath("$[?(@.id == '" + jobId + "')]").isNotEmpty());
    }

    @Test
    void hiddenDetailIs404ForStudentsWithoutAnApplicationAnd200ForApplicants() throws Exception {
        User applicant = newUser("Applicant", "STUDENT");
        applyTo(applicant, jobId);

        hide(jobId, hideBody(version(jobId))).andExpect(status().isOk());

        mvc.perform(get("/jobs/" + jobId).header("Authorization", student.auth())).andExpect(status().isNotFound());
        mvc.perform(get("/jobs/" + jobId).header("Authorization", applicant.auth()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.visibility").value("HIDDEN"))
                .andExpect(jsonPath("$.acceptingApplications").value(false));
    }

    @Test
    void applyingToAHiddenJobIsRefusedAndCreatesNothing() throws Exception {
        String cv = uploadCv(student, "cv.pdf");
        hide(jobId, hideBody(version(jobId))).andExpect(status().isOk());

        mvc.perform(post("/jobs/" + jobId + "/applications").header("Authorization", student.auth())
                        .contentType(MediaType.APPLICATION_JSON).content(json("cvVersionId", cv, "coverNote", "Hi")))
                .andExpect(status().is4xxClientError());

        org.assertj.core.api.Assertions.assertThat(jdbc.queryForObject(
                "select count(*) from application where job_id = ?", Long.class, UUID.fromString(jobId))).isZero();
    }

    @Test
    void restoreKeepsPublicationStateAndDeadline() throws Exception {
        java.time.Instant deadline = jdbc.queryForObject("select deadline_at from job_posting where job_id = ?",
                java.sql.Timestamp.class, UUID.fromString(jobId)).toInstant();
        hide(jobId, hideBody(version(jobId))).andExpect(status().isOk());

        restore(jobId, json("reason", "Checked with the recruiter", "version", version(jobId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.visibility").value("VISIBLE"))
                .andExpect(jsonPath("$.state").value("PUBLISHED"))
                .andExpect(jsonPath("$.history.length()").value(2))
                .andExpect(jsonPath("$.history[0].action").value("RESTORE"));

        org.assertj.core.api.Assertions.assertThat(jdbc.queryForObject("select deadline_at from job_posting where job_id = ?",
                java.sql.Timestamp.class, UUID.fromString(jobId)).toInstant()).isEqualTo(deadline);
        studentList().andExpect(jsonPath("$[?(@.id == '" + jobId + "')]").isNotEmpty());
    }

    @Test
    void invalidRequestsAre400AndChangeNothing() throws Exception {
        long v = version(jobId);
        hide(jobId, json("version", v)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.category").exists());
        hide(jobId, json("category", "RUDE", "version", v)).andExpect(status().isBadRequest());
        hide(jobId, json("category", "FRAUD")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.version").exists());
        hide(jobId, json("category", "FRAUD", "note", "x".repeat(501), "version", v)).andExpect(status().isBadRequest());
        org.assertj.core.api.Assertions.assertThat(jdbc.queryForObject(
                "select visibility from job_posting where job_id = ?", String.class, UUID.fromString(jobId)))
                .isEqualTo("VISIBLE");

        hide(jobId, hideBody(v)).andExpect(status().isOk());
        restore(jobId, json("version", version(jobId))).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.reason").exists());
        restore(jobId, json("reason", "  ", "version", version(jobId))).andExpect(status().isBadRequest());
        org.assertj.core.api.Assertions.assertThat(jdbc.queryForObject(
                "select count(*) from job_moderation where job_id = ?", Long.class, UUID.fromString(jobId))).isEqualTo(1);
    }

    @Test
    void staleVersionRepeatedHideAndRepeatedRestoreAre409() throws Exception {
        long v = version(jobId);
        hide(jobId, hideBody(v + 5)).andExpect(status().isConflict());
        hide(jobId, hideBody(v)).andExpect(status().isOk());
        hide(jobId, hideBody(version(jobId))).andExpect(status().isConflict());
        // the first hide used version v, which is now stale
        restore(jobId, json("reason", "Fine", "version", v)).andExpect(status().isConflict());
        restore(jobId, json("reason", "Fine", "version", version(jobId))).andExpect(status().isOk());
        restore(jobId, json("reason", "Again", "version", version(jobId))).andExpect(status().isConflict());
        org.assertj.core.api.Assertions.assertThat(jdbc.queryForObject(
                "select count(*) from job_moderation where job_id = ?", Long.class, UUID.fromString(jobId))).isEqualTo(2);
    }

    @Test
    void aRecruiterEditAfterTheAdminOpenedTheJobMakesTheVersionStale() throws Exception {
        long v = version(jobId);
        String body = mvc.perform(get("/recruiter/jobs/" + jobId).header("Authorization", recruiter.auth()))
                .andReturn().getResponse().getContentAsString();
        mvc.perform(put("/recruiter/jobs/" + jobId).header("Authorization", recruiter.auth())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("title", "Barista renamed", "description", "Work",
                                "skills", raw("[\"Coffee\"]"), "city", "Ho Chi Minh City",
                                "employmentType", "PART_TIME", "workArrangement", "ON_SITE",
                                "schedule", "Weekends", "deadline", JsonPath.read(body, "$.deadline"))))
                .andExpect(status().isOk());

        hide(jobId, hideBody(v)).andExpect(status().isConflict());
    }

    @Test
    void recruiterSeesTheReasonWhileHiddenAndNotAfterRestore() throws Exception {
        mvc.perform(get("/recruiter/jobs").header("Authorization", recruiter.auth()))
                .andExpect(jsonPath("$[0].moderationReason").value(nullValue()));

        hide(jobId, hideBody(version(jobId))).andExpect(status().isOk());
        mvc.perform(get("/recruiter/jobs").header("Authorization", recruiter.auth()))
                .andExpect(jsonPath("$[0].visibility").value("HIDDEN"))
                .andExpect(jsonPath("$[0].moderationReason").value(containsString("Asks for a deposit")));

        restore(jobId, json("reason", "Fine", "version", version(jobId))).andExpect(status().isOk());
        mvc.perform(get("/recruiter/jobs").header("Authorization", recruiter.auth()))
                .andExpect(jsonPath("$[0].moderationReason").value(nullValue()));
    }
}
