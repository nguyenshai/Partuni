package com.partuni.admin;

import com.partuni.support.FlowIT;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** UC17 Manage users (api.md v1.2). */
class AdminUserControllerIT extends FlowIT {

    private User admin;
    private User student;

    @BeforeEach
    void setUp() throws Exception {
        admin = newAdmin();
        student = newUser("Hoang Van Duc", "STUDENT");
    }

    private ResultActions suspend(String id, String body) throws Exception {
        return mvc.perform(post("/admin/users/" + id + "/suspend").header("Authorization", admin.auth())
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions reactivate(String id, String body) throws Exception {
        return mvc.perform(post("/admin/users/" + id + "/reactivate").header("Authorization", admin.auth())
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    @Test
    void nonAdminsAre403() throws Exception {
        User recruiter = newUser("R", "RECRUITER");
        mvc.perform(get("/admin/users").header("Authorization", student.auth())).andExpect(status().isForbidden());
        mvc.perform(get("/admin/users").header("Authorization", recruiter.auth())).andExpect(status().isForbidden());
        mvc.perform(get("/admin/users")).andExpect(status().isUnauthorized());
    }

    @Test
    void adminLoginReturnsAdministratorRole() throws Exception {
        mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json("email", admin.email(), "password", PASSWORD)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("ADMINISTRATOR"));
    }

    @Test
    void listFiltersByQueryRoleAndState() throws Exception {
        User recruiter = recruiterWithCompany("Unique Bakery " + UUID.randomUUID().toString().substring(0, 6));
        mvc.perform(get("/admin/users?query=hoang van duc&role=STUDENT").header("Authorization", admin.auth()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.accountId == '" + student.id() + "')].displayName").value("Hoang Van Duc"))
                .andExpect(jsonPath("$[?(@.accountId == '" + student.id() + "')].state").value("ACTIVE"));
        mvc.perform(get("/admin/users?query=" + recruiter.email().toUpperCase()).header("Authorization", admin.auth()))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].role").value("RECRUITER"))
                .andExpect(jsonPath("$[0].displayName").value(org.hamcrest.Matchers.startsWith("Unique Bakery")));
        mvc.perform(get("/admin/users?query=" + student.email() + "&state=SUSPENDED").header("Authorization", admin.auth()))
                .andExpect(jsonPath("$").isEmpty());
        mvc.perform(get("/admin/users?role=KING").header("Authorization", admin.auth())).andExpect(status().isBadRequest());
        mvc.perform(get("/admin/users?state=LOCKED").header("Authorization", admin.auth())).andExpect(status().isBadRequest());
    }

    @Test
    void detailHasNoPasswordHash() throws Exception {
        mvc.perform(get("/admin/users/" + student.id()).header("Authorization", admin.auth()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(student.email()))
                .andExpect(jsonPath("$.stateHistory").isEmpty())
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
        mvc.perform(get("/admin/users/" + UUID.randomUUID()).header("Authorization", admin.auth()))
                .andExpect(status().isNotFound());
    }

    @Test
    void suspendWithDefaultReasonBlocksTokenAndLogin() throws Exception {
        suspend(student.id().toString(), "{}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.state").value("SUSPENDED"))
                .andExpect(jsonPath("$.stateHistory[0].fromState").value("ACTIVE"))
                .andExpect(jsonPath("$.stateHistory[0].toState").value("SUSPENDED"))
                .andExpect(jsonPath("$.stateHistory[0].reason").value("Violated app policy"))
                .andExpect(jsonPath("$.stateHistory[0].adminEmail").value(admin.email()));

        mvc.perform(get("/applications").header("Authorization", student.auth())).andExpect(status().isUnauthorized());
        mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json("email", student.email(), "password", PASSWORD)))
                .andExpect(status().isForbidden());
    }

    @Test
    void suspendChecks() throws Exception {
        suspend(UUID.randomUUID().toString(), "{}").andExpect(status().isNotFound());
        suspend(admin.id().toString(), "{}").andExpect(status().isBadRequest());
        suspend(student.id().toString(), json("reason", "x".repeat(501))).andExpect(status().isBadRequest());
        suspend(student.id().toString(), json("reason", "Spam")).andExpect(status().isOk())
                .andExpect(jsonPath("$.stateHistory[0].reason").value("Spam"));
        suspend(student.id().toString(), "{}").andExpect(status().isConflict());
    }

    @Test
    void reactivateRestoresAccessAndHistoryIsNewestFirst() throws Exception {
        reactivate(student.id().toString(), "{}").andExpect(status().isConflict());
        suspend(student.id().toString(), json("reason", "Spam")).andExpect(status().isOk());
        reactivate(student.id().toString(), json("reason", "Appeal accepted"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.state").value("ACTIVE"))
                .andExpect(jsonPath("$.stateHistory.length()").value(2))
                .andExpect(jsonPath("$.stateHistory[0].toState").value("ACTIVE"))
                .andExpect(jsonPath("$.stateHistory[0].reason").value("Appeal accepted"));
        reactivate(UUID.randomUUID().toString(), "{}").andExpect(status().isNotFound());
        mvc.perform(get("/applications").header("Authorization", student.auth())).andExpect(status().isOk());
    }

    @Test
    void suspendedRecruitersJobsLeaveSearchAndComeBackOnReactivate() throws Exception {
        String company = "Hidden Tea " + UUID.randomUUID().toString().substring(0, 6);
        User recruiter = recruiterWithCompany(company);
        String job = publishedJob(recruiter, "Tea maker");
        suspend(recruiter.id().toString(), "{}").andExpect(status().isOk());

        mvc.perform(get("/jobs?keyword=" + company).header("Authorization", student.auth()))
                .andExpect(jsonPath("$").isEmpty());
        mvc.perform(get("/jobs/" + job).header("Authorization", student.auth()))
                .andExpect(jsonPath("$.acceptingApplications").value(false));

        reactivate(recruiter.id().toString(), "{}").andExpect(status().isOk());
        mvc.perform(get("/jobs?keyword=" + company).header("Authorization", student.auth()))
                .andExpect(jsonPath("$.length()").value(1));
    }
}
