package com.partuni.application.student;

import com.partuni.support.FlowIT;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** UC10 Track my applications (api.md v1.2). */
class StudentApplicationsIT extends FlowIT {

    private User recruiter;
    private User student;

    @BeforeEach
    void setUp() throws Exception {
        recruiter = recruiterWithCompany("Track Co");
        student = newUser("Tran Thi Lan", "STUDENT");
    }

    @Test
    void emptyListIsValid() throws Exception {
        mvc.perform(get("/applications").header("Authorization", student.auth()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isEmpty());
    }

    @Test
    void listIsNewestFirstWithAvailability() throws Exception {
        String job1 = publishedJob(recruiter, "First");
        String job2 = publishedJob(recruiter, "Second");
        applyTo(student, job1);
        applyTo(student, job2);
        mvc.perform(post("/recruiter/jobs/" + job1 + "/close").header("Authorization", recruiter.auth()))
                .andExpect(status().isOk());

        mvc.perform(get("/applications").header("Authorization", student.auth()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].jobTitle").value("Second"))
                .andExpect(jsonPath("$[0].companyName").value("Track Co"))
                .andExpect(jsonPath("$[0].status").value("PENDING"))
                .andExpect(jsonPath("$[0].jobAvailability").value("OPEN"))
                .andExpect(jsonPath("$[1].jobTitle").value("First"))
                .andExpect(jsonPath("$[1].jobAvailability").value("CLOSED"));
    }

    @Test
    void statusFilterAndUnknownStatus400() throws Exception {
        String app = applyTo(student, publishedJob(recruiter, "Barista"));
        mvc.perform(post("/recruiter/applications/" + app + "/decision").header("Authorization", recruiter.auth())
                        .contentType("application/json").content(json("decision", "ACCEPTED")))
                .andExpect(status().isOk());
        applyTo(student, publishedJob(recruiter, "Cashier"));

        mvc.perform(get("/applications?status=ACCEPTED").header("Authorization", student.auth()))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].jobTitle").value("Barista"));
        mvc.perform(get("/applications?status=WAITING").header("Authorization", student.auth()))
                .andExpect(status().isBadRequest());
    }

    @Test
    void suspendedRecruiterMakesJobUnavailable() throws Exception {
        applyTo(student, publishedJob(recruiter, "Barista"));
        jdbc.update("update account set account_state = 'SUSPENDED' where account_id = ?", recruiter.id());
        mvc.perform(get("/applications").header("Authorization", student.auth()))
                .andExpect(jsonPath("$[0].jobAvailability").value("UNAVAILABLE"))
                .andExpect(jsonPath("$[0].status").value("PENDING"));
    }

    @Test
    void detailHasV11FieldsSnapshotsAndHistory() throws Exception {
        String app = applyTo(student, publishedJob(recruiter, "Barista"));
        mvc.perform(post("/recruiter/applications/" + app + "/decision").header("Authorization", recruiter.auth())
                        .contentType("application/json").content(json("decision", "REJECTED", "message", "Sorry")))
                .andExpect(status().isOk());

        mvc.perform(get("/applications/" + app).header("Authorization", student.auth()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.applicationId").value(app))
                .andExpect(jsonPath("$.jobTitle").value("Barista"))
                .andExpect(jsonPath("$.companyName").value("Track Co"))
                .andExpect(jsonPath("$.status").value("REJECTED"))
                .andExpect(jsonPath("$.cvVersionId").isNotEmpty())
                .andExpect(jsonPath("$.coverNote").value("Hi"))
                .andExpect(jsonPath("$.jobAvailability").value("OPEN"))
                .andExpect(jsonPath("$.cvDisplayName").value("cv"))
                .andExpect(jsonPath("$.submittedProfile.fullName").value("Tran Thi Lan"))
                .andExpect(jsonPath("$.portfolioLinks").isArray())
                .andExpect(jsonPath("$.history.length()").value(2))
                .andExpect(jsonPath("$.history[0].status").value("PENDING"))
                .andExpect(jsonPath("$.history[1].status").value("REJECTED"))
                .andExpect(jsonPath("$.history[1].message").value("Sorry"))
                .andExpect(jsonPath("$.history[1].actorAccountId").doesNotExist());
    }

    @Test
    void submittedCvDownloadsEvenAfterRemovalFromLibrary() throws Exception {
        String app = applyTo(student, publishedJob(recruiter, "Barista"));
        String cvId = jdbc.queryForObject("select submitted_cv_version_id::text from application where application_id = ?",
                String.class, UUID.fromString(app));
        mvc.perform(delete("/cvs/" + cvId).header("Authorization", student.auth())).andExpect(status().isNoContent());

        mvc.perform(get("/applications/" + app + "/cv").header("Authorization", student.auth()))
                .andExpect(status().isOk())
                .andExpect(content().contentType("application/pdf"))
                .andExpect(header().string("Content-Disposition", org.hamcrest.Matchers.containsString("attachment")));
    }

    @Test
    void otherStudentsApplicationIs404() throws Exception {
        String app = applyTo(student, publishedJob(recruiter, "Barista"));
        User other = newUser("Other", "STUDENT");
        mvc.perform(get("/applications/" + app).header("Authorization", other.auth())).andExpect(status().isNotFound());
        mvc.perform(get("/applications/" + app + "/cv").header("Authorization", other.auth()))
                .andExpect(status().isNotFound());
    }
}
