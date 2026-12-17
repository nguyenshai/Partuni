package com.partuni.application.recruiter;

import com.partuni.support.FlowIT;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.*;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** UC13 applicants, UC14 application detail and CV, UC15 decision (api.md v1.2). */
class RecruiterApplicationControllerIT extends FlowIT {

    private User recruiter;
    private User student;
    private String job;
    private String app;

    @BeforeEach
    void setUp() throws Exception {
        recruiter = recruiterWithCompany("Review Co");
        job = publishedJob(recruiter, "Barista");
        student = newUser("Le Van Binh", "STUDENT");
        app = applyTo(student, job);
    }

    private ResultActions decide(User who, String applicationId, String body) throws Exception {
        return mvc.perform(post("/recruiter/applications/" + applicationId + "/decision")
                .header("Authorization", who.auth()).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    @Test
    void listApplicantsNewestFirstWithStatusFilter() throws Exception {
        User second = newUser("Pham Thi Cuc", "STUDENT");
        String app2 = applyTo(second, job);
        decide(recruiter, app, json("decision", "ACCEPTED")).andExpect(status().isOk());

        mvc.perform(get("/recruiter/jobs/" + job + "/applications").header("Authorization", recruiter.auth()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].applicationId").value(app2))
                .andExpect(jsonPath("$[0].applicantName").value("Pham Thi Cuc"))
                .andExpect(jsonPath("$[0].status").value("PENDING"))
                .andExpect(jsonPath("$[1].status").value("ACCEPTED"));
        mvc.perform(get("/recruiter/jobs/" + job + "/applications?status=PENDING").header("Authorization", recruiter.auth()))
                .andExpect(jsonPath("$.length()").value(1));
        mvc.perform(get("/recruiter/jobs/" + job + "/applications?status=NOPE").header("Authorization", recruiter.auth()))
                .andExpect(status().isBadRequest());
    }

    @Test
    void listWorksOnClosedJobAndEmptyIsValid() throws Exception {
        mvc.perform(post("/recruiter/jobs/" + job + "/close").header("Authorization", recruiter.auth()))
                .andExpect(status().isOk());
        mvc.perform(get("/recruiter/jobs/" + job + "/applications").header("Authorization", recruiter.auth()))
                .andExpect(jsonPath("$.length()").value(1));
        String empty = publishedJob(recruiter, "Cashier");
        mvc.perform(get("/recruiter/jobs/" + empty + "/applications").header("Authorization", recruiter.auth()))
                .andExpect(status().isOk()).andExpect(jsonPath("$").isEmpty());
    }

    @Test
    void listOtherRecruitersJob403UnknownJob404StudentForbidden() throws Exception {
        User other = recruiterWithCompany("Other Co");
        mvc.perform(get("/recruiter/jobs/" + job + "/applications").header("Authorization", other.auth()))
                .andExpect(status().isForbidden());
        mvc.perform(get("/recruiter/jobs/" + UUID.randomUUID() + "/applications").header("Authorization", other.auth()))
                .andExpect(status().isNotFound());
        mvc.perform(get("/recruiter/jobs/" + job + "/applications").header("Authorization", student.auth()))
                .andExpect(status().isForbidden());
    }

    @Test
    void detailShowsSnapshotCvAndHistoryAndViewingKeepsStatus() throws Exception {
        mvc.perform(get("/recruiter/applications/" + app).header("Authorization", recruiter.auth()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.applicationId").value(app))
                .andExpect(jsonPath("$.jobId").value(job))
                .andExpect(jsonPath("$.jobTitle").value("Barista"))
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.coverNote").value("Hi"))
                .andExpect(jsonPath("$.submittedProfile.fullName").value("Le Van Binh"))
                .andExpect(jsonPath("$.submittedProfile.contactEmail").value(student.email()))
                .andExpect(jsonPath("$.cv.displayName").value("cv"))
                .andExpect(jsonPath("$.cv.originalFilename").value("cv.pdf"))
                .andExpect(jsonPath("$.cv.sizeBytes").isNumber())
                .andExpect(jsonPath("$.history.length()").value(1));
        String status = jdbc.queryForObject("select status from application where application_id = ?",
                String.class, UUID.fromString(app));
        assertThat(status).isEqualTo("PENDING");
    }

    @Test
    void otherRecruiterAndUnknownApplicationAre404() throws Exception {
        User other = recruiterWithCompany("Other Co");
        mvc.perform(get("/recruiter/applications/" + app).header("Authorization", other.auth()))
                .andExpect(status().isNotFound());
        mvc.perform(get("/recruiter/applications/" + app + "/cv").header("Authorization", other.auth()))
                .andExpect(status().isNotFound());
        decide(other, app, json("decision", "ACCEPTED")).andExpect(status().isNotFound());
        mvc.perform(get("/recruiter/applications/" + UUID.randomUUID()).header("Authorization", recruiter.auth()))
                .andExpect(status().isNotFound());
    }

    @Test
    void cvDownloadIsPdf() throws Exception {
        mvc.perform(get("/recruiter/applications/" + app + "/cv").header("Authorization", recruiter.auth()))
                .andExpect(status().isOk())
                .andExpect(content().contentType("application/pdf"));
    }

    @Test
    void acceptSavesStatusAndHistoryWithMessage() throws Exception {
        decide(recruiter, app, json("decision", "ACCEPTED", "message", "Welcome aboard"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACCEPTED"))
                .andExpect(jsonPath("$.history.length()").value(2))
                .andExpect(jsonPath("$.history[1].message").value("Welcome aboard"));
        var row = jdbc.queryForMap("select actor_account_id, status_from, status_to from application_status_history "
                + "where application_id = ? and status_to = 'ACCEPTED'", UUID.fromString(app));
        assertThat(row.get("actor_account_id")).isEqualTo(recruiter.id());
        assertThat(row.get("status_from")).isEqualTo("PENDING");
    }

    @Test
    void decisionCheckOrder() throws Exception {
        decide(recruiter, UUID.randomUUID().toString(), json("decision", "MAYBE")).andExpect(status().isNotFound());
        decide(recruiter, app, json("decision", "MAYBE"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields.decision").isNotEmpty());
        decide(recruiter, app, json("message", "no decision"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields.decision").isNotEmpty());
        decide(recruiter, app, json("decision", "REJECTED", "message", "x".repeat(501)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields.message").isNotEmpty());
        decide(recruiter, app, json("decision", "REJECTED")).andExpect(status().isOk());
        // already decided: 409, and a bad body on a decided application is still 400 first
        decide(recruiter, app, json("decision", "ACCEPTED")).andExpect(status().isConflict());
        decide(recruiter, app, json("decision", "MAYBE")).andExpect(status().isBadRequest());
    }

    @Test
    void decisionAllowedOnClosedJob() throws Exception {
        mvc.perform(post("/recruiter/jobs/" + job + "/close").header("Authorization", recruiter.auth()))
                .andExpect(status().isOk());
        decide(recruiter, app, json("decision", "ACCEPTED")).andExpect(status().isOk());
    }

    @Test
    void concurrentDecisionsOnlyOneWins() throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(4);
        try {
            CountDownLatch start = new CountDownLatch(1);
            List<Future<Integer>> results = new ArrayList<>();
            for (int i = 0; i < 4; i++) {
                String decision = i % 2 == 0 ? "ACCEPTED" : "REJECTED";
                results.add(pool.submit(() -> {
                    start.await();
                    return decide(recruiter, app, json("decision", decision)).andReturn().getResponse().getStatus();
                }));
            }
            start.countDown();
            List<Integer> codes = new ArrayList<>();
            for (Future<Integer> f : results) {
                codes.add(f.get(30, TimeUnit.SECONDS));
            }
            assertThat(codes).containsOnly(200, 409);
            assertThat(codes.stream().filter(c -> c == 200).count()).isEqualTo(1);
            Integer decisions = jdbc.queryForObject("select count(*) from application_status_history "
                    + "where application_id = ? and status_from = 'PENDING'", Integer.class, UUID.fromString(app));
            assertThat(decisions).isEqualTo(1);
        } finally {
            pool.shutdownNow();
        }
    }
}
