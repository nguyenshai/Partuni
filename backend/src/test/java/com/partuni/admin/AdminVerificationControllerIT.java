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

/** UC19 Verify company account and UC11 A2/A3 (plan task 8). */
class AdminVerificationControllerIT extends FlowIT {

    private User admin;
    private User recruiter;
    private User student;
    private String companyName;

    @BeforeEach
    void setUp() throws Exception {
        admin = newAdmin();
        student = newUser("Student One", "STUDENT");
        companyName = "Verified Bakery " + UUID.randomUUID().toString().substring(0, 6);
        recruiter = recruiterWithCompany(companyName);
    }

    private ResultActions request(User r, String body) throws Exception {
        return mvc.perform(post("/recruiter/company/verification").header("Authorization", r.auth())
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private String validRequest() {
        return json("businessName", "Bakery Co. Ltd", "businessReference", "0312345678");
    }

    /** Submits a request for the default recruiter and returns the verification id. */
    private String submit() throws Exception {
        String body = request(recruiter, validRequest()).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    private long version(String id) throws Exception {
        String body = mvc.perform(get("/admin/verifications/" + id).header("Authorization", admin.auth()))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(body, "$.version")).longValue();
    }

    private ResultActions decide(String id, String body) throws Exception {
        return mvc.perform(post("/admin/verifications/" + id + "/decision").header("Authorization", admin.auth())
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions verify(String id) throws Exception {
        return decide(id, json("decision", "VERIFIED", "note", "Matches the registry", "version", version(id)));
    }

    private ResultActions company(User r) throws Exception {
        return mvc.perform(get("/recruiter/company").header("Authorization", r.auth()));
    }

    private void rename(User r, String newName) throws Exception {
        mvc.perform(put("/recruiter/company").header("Authorization", r.auth())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("name", newName, "description", "A company", "city", "Ho Chi Minh City",
                                "contactEmail", "hr@company.test")))
                .andExpect(status().isOk());
    }

    @Test
    void nonAdminsAre403() throws Exception {
        mvc.perform(get("/admin/verifications").header("Authorization", student.auth())).andExpect(status().isForbidden());
        mvc.perform(get("/admin/verifications").header("Authorization", recruiter.auth())).andExpect(status().isForbidden());
        mvc.perform(get("/admin/verifications")).andExpect(status().isUnauthorized());
        mvc.perform(post("/recruiter/company/verification").header("Authorization", student.auth())
                .contentType(MediaType.APPLICATION_JSON).content(validRequest())).andExpect(status().isForbidden());
    }

    @Test
    void aRequestNeedsACompleteProfileAndBothFields() throws Exception {
        User fresh = newUser("No company yet", "RECRUITER");
        request(fresh, validRequest()).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.company").exists());
        request(recruiter, json("businessName", " ", "businessReference", "")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.businessName").exists())
                .andExpect(jsonPath("$.fields.businessReference").exists());
        request(recruiter, json("businessName", "x".repeat(201), "businessReference", "1")).andExpect(status().isBadRequest());
        company(recruiter).andExpect(jsonPath("$.verificationStatus").value(nullValue()));
    }

    @Test
    void aRequestIsPendingAndASecondOneIs409() throws Exception {
        String id = submit();
        company(recruiter).andExpect(jsonPath("$.verificationStatus").value("PENDING"));
        request(recruiter, validRequest()).andExpect(status().isConflict());

        mvc.perform(get("/admin/verifications?status=PENDING").header("Authorization", admin.auth()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == '" + id + "')].companyName").value(hasItem(companyName)))
                .andExpect(jsonPath("$[?(@.id == '" + id + "')].status").value(hasItem("PENDING")));
        mvc.perform(get("/admin/verifications?status=VERIFIED").header("Authorization", admin.auth()))
                .andExpect(jsonPath("$[?(@.id == '" + id + "')]").isEmpty());
        mvc.perform(get("/admin/verifications?status=MAYBE").header("Authorization", admin.auth()))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/admin/verifications/" + id).header("Authorization", admin.auth()))
                .andExpect(jsonPath("$.businessName").value("Bakery Co. Ltd"))
                .andExpect(jsonPath("$.businessReference").value("0312345678"))
                .andExpect(jsonPath("$.company.contactEmail").value("hr@company.test"))
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
        mvc.perform(get("/admin/verifications/" + UUID.randomUUID()).header("Authorization", admin.auth()))
                .andExpect(status().isNotFound());
    }

    @Test
    void verifyShowsTheBadgeOnCompanyAndJobs() throws Exception {
        String job = publishedJob(recruiter, "Barista " + UUID.randomUUID().toString().substring(0, 6));
        mvc.perform(get("/jobs/" + job).header("Authorization", student.auth()))
                .andExpect(jsonPath("$.companyVerified").value(false));

        String id = submit();
        verify(id).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("VERIFIED"))
                .andExpect(jsonPath("$.reviewNote").value("Matches the registry"))
                .andExpect(jsonPath("$.reviewerEmail").value(admin.email()));

        company(recruiter).andExpect(jsonPath("$.verificationStatus").value("VERIFIED"));
        mvc.perform(get("/jobs/" + job).header("Authorization", student.auth()))
                .andExpect(jsonPath("$.companyVerified").value(true));
        mvc.perform(get("/jobs").header("Authorization", student.auth()))
                .andExpect(jsonPath("$[?(@.id == '" + job + "')].companyVerified").value(hasItem(true)));
        request(recruiter, validRequest()).andExpect(status().isConflict());
    }

    @Test
    void rejectShowsNoBadgeKeepsHistoryAndAllowsAResubmission() throws Exception {
        String first = submit();
        decide(first, json("decision", "REJECTED", "note", "Reference not found", "version", version(first)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("REJECTED"));
        company(recruiter).andExpect(jsonPath("$.verificationStatus").value("REJECTED"))
                .andExpect(jsonPath("$.verificationNote").value("Reference not found"));
        String job = publishedJob(recruiter, "Cashier " + UUID.randomUUID().toString().substring(0, 6));
        mvc.perform(get("/jobs/" + job).header("Authorization", student.auth()))
                .andExpect(jsonPath("$.companyVerified").value(false));

        String second = submit();
        org.assertj.core.api.Assertions.assertThat(second).isNotEqualTo(first);
        company(recruiter).andExpect(jsonPath("$.verificationStatus").value("PENDING"))
                .andExpect(jsonPath("$.verificationNote").value(nullValue()));
        mvc.perform(get("/admin/verifications/" + second).header("Authorization", admin.auth()))
                .andExpect(jsonPath("$.history.length()").value(2))
                .andExpect(jsonPath("$.history[1].status").value("REJECTED"));
        org.assertj.core.api.Assertions.assertThat(jdbc.queryForObject(
                "select count(*) from company_verification where company_id = (select company_id from company "
                        + "where recruiter_account_id = ?)", Long.class, recruiter.id())).isEqualTo(2);
    }

    @Test
    void renamingAVerifiedCompanyRemovesTheBadgeAtOnceAndOpensANewRequest() throws Exception {
        String job = publishedJob(recruiter, "Barista " + UUID.randomUUID().toString().substring(0, 6));
        String id = submit();
        verify(id).andExpect(status().isOk());
        mvc.perform(get("/jobs").header("Authorization", student.auth()))
                .andExpect(jsonPath("$[?(@.id == '" + job + "')].companyVerified").value(hasItem(true)));

        String newName = companyName + " Renamed";
        rename(recruiter, newName);

        mvc.perform(get("/jobs").header("Authorization", student.auth()))
                .andExpect(jsonPath("$[?(@.id == '" + job + "')].companyVerified").value(hasItem(false)));
        mvc.perform(get("/jobs/" + job).header("Authorization", student.auth()))
                .andExpect(jsonPath("$.companyVerified").value(false));
        company(recruiter).andExpect(jsonPath("$.verificationStatus").value("PENDING"));
        mvc.perform(get("/admin/verifications?status=PENDING").header("Authorization", admin.auth()))
                .andExpect(jsonPath("$[?(@.companyName == '" + newName + "')]").isNotEmpty());
    }

    @Test
    void savingTheProfileWithoutChangingTheNameKeepsTheBadge() throws Exception {
        verify(submit()).andExpect(status().isOk());
        rename(recruiter, companyName);
        company(recruiter).andExpect(jsonPath("$.verificationStatus").value("VERIFIED"));
    }

    @Test
    void renamingWhilePendingMakesTheAdminsVersionStale() throws Exception {
        String id = submit();
        long v = version(id);
        rename(recruiter, companyName + " Again");

        decide(id, json("decision", "VERIFIED", "note", "ok", "version", v)).andExpect(status().isConflict());
        company(recruiter).andExpect(jsonPath("$.verificationStatus").value("PENDING"));
        verify(id).andExpect(status().isOk());
    }

    @Test
    void invalidDecisionsAre400409And404() throws Exception {
        String id = submit();
        long v = version(id);
        decide(id, json("decision", "VERIFIED", "version", v)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.note").exists());
        decide(id, json("decision", "VERIFIED", "note", "  ", "version", v)).andExpect(status().isBadRequest());
        decide(id, json("decision", "VERIFIED", "note", "ok")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.version").exists());
        decide(id, json("note", "ok", "version", v)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.decision").exists());
        decide(id, json("decision", "PENDING", "note", "ok", "version", v)).andExpect(status().isBadRequest());
        decide(id, json("decision", "VERIFIED", "note", "x".repeat(501), "version", v)).andExpect(status().isBadRequest());
        company(recruiter).andExpect(jsonPath("$.verificationStatus").value("PENDING"));

        decide(id, json("decision", "VERIFIED", "note", "ok", "version", v + 7)).andExpect(status().isConflict());
        decide(UUID.randomUUID().toString(), json("decision", "VERIFIED", "note", "ok", "version", v))
                .andExpect(status().isNotFound());

        decide(id, json("decision", "VERIFIED", "note", "ok", "version", v)).andExpect(status().isOk());
        decide(id, json("decision", "REJECTED", "note", "changed my mind", "version", version(id)))
                .andExpect(status().isConflict());
        company(recruiter).andExpect(jsonPath("$.verificationStatus").value("VERIFIED"));
    }

    @Test
    void anUnverifiedCompanyCanStillPublish() throws Exception {
        String job = publishedJob(recruiter, "Waiter " + UUID.randomUUID().toString().substring(0, 6));
        mvc.perform(get("/jobs/" + job).header("Authorization", student.auth()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.companyVerified").value(false))
                .andExpect(jsonPath("$.acceptingApplications").value(true));
    }
}
