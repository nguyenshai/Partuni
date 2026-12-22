package com.partuni.job.recruiter;

import com.jayway.jsonpath.JsonPath;
import com.partuni.support.PostgresIT;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.ResultActions;

import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class RecruiterJobControllerIT extends PostgresIT {

    @Autowired
    JdbcTemplate jdbc;

    private String recruiter;

    @BeforeEach
    void recruiterWithCompany() throws Exception {
        recruiter = recruiterWithCompany(true);
    }

    /** A new recruiter; with a complete company when {@code complete}, or with no company at all. */
    String recruiterWithCompany(boolean complete) throws Exception {
        String token = newToken("RECRUITER");
        if (complete) {
            mvc.perform(put("/recruiter/company").header("Authorization", bearer(token))
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json("name", "Highlands Coffee", "description", "Coffee chain",
                                    "city", "Ho Chi Minh City", "contactEmail", "hr@highlands.test")))
                    .andExpect(status().isOk());
        }
        return token;
    }

    static String future(int days) {
        return Instant.now().plus(Duration.ofDays(days)).truncatedTo(ChronoUnit.MINUTES).toString();
    }

    static String validJob(String deadline) {
        return json("title", "Barista", "description", "Make coffee", "requirements", "Friendly",
                "skills", raw("[\"Customer service\",\"English\"]"), "city", "Ho Chi Minh City",
                "employmentType", "PART_TIME", "workArrangement", "ON_SITE", "schedule", "Mon, Wed, Fri 07:00-11:00",
                "deadline", deadline, "salaryMin", 3000000, "salaryMax", 5000000);
    }

    /** {@link #validJob} plus extra JSON members, e.g. {@code "\"payPeriod\":\"HOUR\""}. */
    static String validJobWith(String deadline, String extraMembers) {
        return validJob(deadline).replaceFirst("}\\s*$", "," + extraMembers + "}");
    }

    private ResultActions call(String token, org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder req)
            throws Exception {
        return mvc.perform(req.header("Authorization", bearer(token)));
    }

    String create(String token, String body) throws Exception {
        String response = call(token, post("/recruiter/jobs").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(response, "$.id");
    }

    String createPublished(String token) throws Exception {
        String id = create(token, validJob(future(7)));
        call(token, post("/recruiter/jobs/" + id + "/publish")).andExpect(status().isOk());
        return id;
    }

    @Test
    void createDraftWithMissingFields201() throws Exception {
        call(recruiter, post("/recruiter/jobs").contentType(MediaType.APPLICATION_JSON).content(json("title", "Only a title")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.title").value("Only a title"))
                .andExpect(jsonPath("$.state").value("DRAFT"))
                .andExpect(jsonPath("$.visibility").value("VISIBLE"))
                .andExpect(jsonPath("$.companyName").value("Highlands Coffee"))
                .andExpect(jsonPath("$.skills", hasSize(0)))
                .andExpect(jsonPath("$.postedAt").isEmpty())
                .andExpect(jsonPath("$.acceptingApplications").value(false));
    }

    @Test
    void createWithoutCompany400() throws Exception {
        String noCompany = recruiterWithCompany(false);
        call(noCompany, post("/recruiter/jobs").contentType(MediaType.APPLICATION_JSON).content(json("title", "X")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.company").isNotEmpty());
    }

    @Test
    void negativeSalary400EvenForDraft() throws Exception {
        call(recruiter, post("/recruiter/jobs").contentType(MediaType.APPLICATION_JSON)
                        .content(json("title", "X", "salaryMin", -1)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.salaryMin").isNotEmpty());
    }

    /** B004 (api.md v1.2): min > max is rejected on every save, drafts included, and nothing is saved. */
    @Test
    void salaryMinOverMax400ForDraftCreateAndUpdate() throws Exception {
        call(recruiter, post("/recruiter/jobs").contentType(MediaType.APPLICATION_JSON)
                        .content(json("title", "X", "salaryMin", 9000000, "salaryMax", 5000000)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.salaryMax").isNotEmpty());

        String created = call(recruiter, post("/recruiter/jobs").contentType(MediaType.APPLICATION_JSON)
                        .content(json("title", "Draft", "salaryMin", 1000000)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String id = com.jayway.jsonpath.JsonPath.read(created, "$.id");
        call(recruiter, put("/recruiter/jobs/" + id).contentType(MediaType.APPLICATION_JSON)
                        .content(json("title", "Changed", "salaryMin", 9000000, "salaryMax", 5000000)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.salaryMax").isNotEmpty());
        call(recruiter, get("/recruiter/jobs/" + id))
                .andExpect(jsonPath("$.title").value("Draft"))
                .andExpect(jsonPath("$.salaryMin").value(1000000));
    }

    @Test
    void publishValid200() throws Exception {
        String id = create(recruiter, validJob(future(7)));
        call(recruiter, post("/recruiter/jobs/" + id + "/publish"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.state").value("PUBLISHED"))
                .andExpect(jsonPath("$.visibility").value("VISIBLE"))
                .andExpect(jsonPath("$.postedAt").isNotEmpty())
                .andExpect(jsonPath("$.acceptingApplications").value(true))
                .andExpect(jsonPath("$.salaryMin").value(3000000))
                .andExpect(jsonPath("$.skills[0]").value("Customer service"))
                .andExpect(jsonPath("$.requirements").value("Friendly"))
                .andExpect(jsonPath("$.myApplicationId").isEmpty());
    }

    @Test
    void timestampsInWriteResponsesMatchStoredValues() throws Exception {
        String id = create(recruiter, validJob(future(7)));
        String published = call(recruiter, post("/recruiter/jobs/" + id + "/publish"))
                .andReturn().getResponse().getContentAsString();
        String stored = call(recruiter, get("/recruiter/jobs/" + id)).andReturn().getResponse().getContentAsString();

        org.assertj.core.api.Assertions.assertThat((String) JsonPath.read(published, "$.postedAt"))
                .isEqualTo(JsonPath.read(stored, "$.postedAt"));
    }

    @Test
    void publishMissingField400NamesField() throws Exception {
        String id = create(recruiter, json("title", "Barista"));
        call(recruiter, post("/recruiter/jobs/" + id + "/publish"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("description")))
                .andExpect(jsonPath("$.fields.description").isNotEmpty())
                .andExpect(jsonPath("$.fields.deadline").isNotEmpty());
        call(recruiter, get("/recruiter/jobs/" + id)).andExpect(jsonPath("$.state").value("DRAFT"));
    }

    @Test
    void publishIncompleteCompany400() throws Exception {
        String id = create(recruiter, validJob(future(7)));
        jdbc.update("update company set city = '' where company_id = (select company_id from job_posting where job_id = ?)",
                UUID.fromString(id));
        call(recruiter, post("/recruiter/jobs/" + id + "/publish"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.company").isNotEmpty());
    }

    @Test
    void publishTwice409() throws Exception {
        String id = createPublished(recruiter);
        call(recruiter, post("/recruiter/jobs/" + id + "/publish")).andExpect(status().isConflict());
    }

    @Test
    void putReplacesAllFields() throws Exception {
        String id = create(recruiter, validJob(future(7)));
        call(recruiter, put("/recruiter/jobs/" + id).contentType(MediaType.APPLICATION_JSON).content(json("title", "Cashier")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Cashier"))
                .andExpect(jsonPath("$.description").isEmpty())
                .andExpect(jsonPath("$.skills", hasSize(0)));
    }

    @Test
    void putWithoutPayPeriodKeepsTheSavedOne() throws Exception {
        String id = create(recruiter, validJobWith(future(7), "\"payPeriod\":\"HOUR\""));

        call(recruiter, put("/recruiter/jobs/" + id).contentType(MediaType.APPLICATION_JSON).content(validJob(future(7))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.payPeriod").value("HOUR"));
        call(recruiter, put("/recruiter/jobs/" + id).contentType(MediaType.APPLICATION_JSON)
                .content(validJobWith(future(7), "\"payPeriod\":\"MONTH\"")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.payPeriod").value("MONTH"));
    }

    @Test
    void slotsAreSavedDeduplicatedAndReturnedInDayOrder() throws Exception {
        String body = validJobWith(future(7), "\"slots\":[\"SUN_MORNING\",\"MON_EVENING\",\"SUN_MORNING\"]");
        String id = create(recruiter, body);

        call(recruiter, get("/recruiter/jobs/" + id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slots").value(org.hamcrest.Matchers.contains("MON_EVENING", "SUN_MORNING")));
    }

    @Test
    void unknownSlotOnSave400AndNothingIsSaved() throws Exception {
        int before = JsonPath.<java.util.List<Object>>read(
                call(recruiter, get("/recruiter/jobs")).andReturn().getResponse().getContentAsString(), "$").size();

        call(recruiter, post("/recruiter/jobs").contentType(MediaType.APPLICATION_JSON)
                .content(validJobWith(future(7), "\"slots\":[\"SAT_NIGHT\"]")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.slots").isNotEmpty());

        call(recruiter, get("/recruiter/jobs")).andExpect(jsonPath("$", hasSize(before)));
    }

    @Test
    void putWithoutSlotsKeepsThemAndAnEmptyListClearsThem() throws Exception {
        String id = create(recruiter, validJobWith(future(7), "\"slots\":[\"SAT_MORNING\"]"));

        call(recruiter, put("/recruiter/jobs/" + id).contentType(MediaType.APPLICATION_JSON).content(validJob(future(7))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slots").value(org.hamcrest.Matchers.contains("SAT_MORNING")));
        call(recruiter, put("/recruiter/jobs/" + id).contentType(MediaType.APPLICATION_JSON)
                .content(validJobWith(future(7), "\"slots\":[]")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slots").isEmpty());
    }

    @Test
    void aJobWithoutSlotsStillPublishes() throws Exception {
        String id = create(recruiter, validJob(future(7)));

        call(recruiter, post("/recruiter/jobs/" + id + "/publish"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slots").isEmpty());
    }

    @Test
    void putPublishedRevalidates400() throws Exception {
        String id = createPublished(recruiter);
        call(recruiter, put("/recruiter/jobs/" + id).contentType(MediaType.APPLICATION_JSON).content(json("title", "Cashier")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.description").isNotEmpty());
        call(recruiter, get("/recruiter/jobs/" + id))
                .andExpect(jsonPath("$.title").value("Barista"))
                .andExpect(jsonPath("$.state").value("PUBLISHED"));
    }

    @Test
    void closeThenReopenWithNewDeadline200() throws Exception {
        String id = createPublished(recruiter);
        String postedAt = JsonPath.read(call(recruiter, get("/recruiter/jobs/" + id)).andReturn().getResponse().getContentAsString(), "$.postedAt");

        call(recruiter, post("/recruiter/jobs/" + id + "/close"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.state").value("CLOSED"))
                .andExpect(jsonPath("$.acceptingApplications").value(false));

        String newDeadline = future(14);
        call(recruiter, post("/recruiter/jobs/" + id + "/reopen").contentType(MediaType.APPLICATION_JSON)
                        .content(json("deadline", newDeadline)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.state").value("PUBLISHED"))
                .andExpect(jsonPath("$.deadline").value(newDeadline))
                .andExpect(jsonPath("$.postedAt").value(postedAt));
    }

    @Test
    void reopenPastDeadline400() throws Exception {
        String id = createPublished(recruiter);
        call(recruiter, post("/recruiter/jobs/" + id + "/close")).andExpect(status().isOk());
        call(recruiter, post("/recruiter/jobs/" + id + "/reopen").contentType(MediaType.APPLICATION_JSON)
                        .content(json("deadline", Instant.now().minus(Duration.ofDays(1)).toString())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.deadline").isNotEmpty());
    }

    @Test
    void reopenMissingDeadline400() throws Exception {
        String id = createPublished(recruiter);
        call(recruiter, post("/recruiter/jobs/" + id + "/close")).andExpect(status().isOk());
        call(recruiter, post("/recruiter/jobs/" + id + "/reopen").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.deadline").isNotEmpty());
    }

    @Test
    void reopenNotClosed409AndCloseDraft409() throws Exception {
        String published = createPublished(recruiter);
        call(recruiter, post("/recruiter/jobs/" + published + "/reopen").contentType(MediaType.APPLICATION_JSON)
                        .content(json("deadline", future(14))))
                .andExpect(status().isConflict());
        String draft = create(recruiter, validJob(future(7)));
        call(recruiter, post("/recruiter/jobs/" + draft + "/close")).andExpect(status().isConflict());
    }

    @Test
    void deleteDraft204() throws Exception {
        String id = create(recruiter, validJob(future(7)));
        call(recruiter, delete("/recruiter/jobs/" + id)).andExpect(status().isNoContent());
        call(recruiter, get("/recruiter/jobs/" + id)).andExpect(status().isNotFound());
    }

    @Test
    void deletePublishedOrClosed409() throws Exception {
        String id = createPublished(recruiter);
        call(recruiter, delete("/recruiter/jobs/" + id)).andExpect(status().isConflict());
        call(recruiter, post("/recruiter/jobs/" + id + "/close")).andExpect(status().isOk());
        call(recruiter, delete("/recruiter/jobs/" + id)).andExpect(status().isConflict());
        call(recruiter, post("/recruiter/jobs/" + id + "/publish")).andExpect(status().isConflict());
    }

    @Test
    void otherRecruitersJob403UnknownJob404() throws Exception {
        String id = createPublished(recruiter);
        String other = recruiterWithCompany(true);
        call(other, get("/recruiter/jobs/" + id)).andExpect(status().isForbidden());
        call(other, put("/recruiter/jobs/" + id).contentType(MediaType.APPLICATION_JSON).content(validJob(future(7))))
                .andExpect(status().isForbidden());
        call(other, post("/recruiter/jobs/" + id + "/publish")).andExpect(status().isForbidden());
        call(other, post("/recruiter/jobs/" + id + "/close")).andExpect(status().isForbidden());
        call(other, post("/recruiter/jobs/" + id + "/reopen").contentType(MediaType.APPLICATION_JSON)
                .content(json("deadline", future(9)))).andExpect(status().isForbidden());
        call(other, delete("/recruiter/jobs/" + id)).andExpect(status().isForbidden());
        call(other, get("/recruiter/jobs/" + UUID.randomUUID())).andExpect(status().isNotFound());
        call(other, put("/recruiter/jobs/" + UUID.randomUUID()).contentType(MediaType.APPLICATION_JSON)
                .content(validJob(future(7)))).andExpect(status().isNotFound());
    }

    @Test
    void putOnClosedJobKeepsPublishRulesExceptDeadline() throws Exception {
        String id = createPublished(recruiter);
        call(recruiter, post("/recruiter/jobs/" + id + "/close")).andExpect(status().isOk());

        call(recruiter, put("/recruiter/jobs/" + id).contentType(MediaType.APPLICATION_JSON)
                        .content(json("title", "Only a title")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.description").isNotEmpty());
        call(recruiter, put("/recruiter/jobs/" + id).contentType(MediaType.APPLICATION_JSON)
                        .content(validJob(Instant.now().minus(Duration.ofDays(1)).toString())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.state").value("CLOSED"));
    }

    @Test
    void studentCannotManageJobs403() throws Exception {
        String student = newToken("STUDENT");
        call(student, get("/recruiter/jobs")).andExpect(status().isForbidden());
    }

    @Test
    void listOwnJobsWithStateFilterExpiredAndCount() throws Exception {
        String draft = create(recruiter, json("title", "Draft job"));
        String published = createPublished(recruiter);
        String expired = createPublished(recruiter);
        jdbc.update("update job_posting set deadline_at = now() - interval '1 day' where job_id = ?", UUID.fromString(expired));
        addApplications(UUID.fromString(published), 2);
        createPublished(recruiterWithCompany(true)); // someone else's job must not appear

        call(recruiter, get("/recruiter/jobs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)))
                .andExpect(jsonPath("$[?(@.id == '" + published + "')].applicationCount").value(2))
                .andExpect(jsonPath("$[?(@.id == '" + published + "')].expired").value(false))
                .andExpect(jsonPath("$[?(@.id == '" + expired + "')].expired").value(true))
                .andExpect(jsonPath("$[?(@.id == '" + expired + "')].state").value("PUBLISHED"))
                .andExpect(jsonPath("$[?(@.id == '" + draft + "')].applicationCount").value(0));

        call(recruiter, get("/recruiter/jobs").param("state", "DRAFT"))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].id").value(draft))
                .andExpect(jsonPath("$[0].visibility").value("VISIBLE"));
    }

    /** Inserts applications directly (the apply endpoint arrives in a later task). */
    private void addApplications(UUID jobId, int count) throws Exception {
        for (int i = 0; i < count; i++) {
            String email = uniqueEmail("applicant");
            register("Applicant", email, PASSWORD, "STUDENT");
            UUID student = jdbc.queryForObject("select account_id from account where email = ?", UUID.class, email);
            UUID cv = UUID.randomUUID();
            jdbc.update("insert into cv_version (cv_version_id, student_account_id, display_name, original_filename, "
                    + "private_object_key, size_bytes, uploaded_at) values (?, ?, 'cv', 'cv.pdf', ?, 100, now())",
                    cv, student, "key-" + cv);
            jdbc.update("insert into application (application_id, student_account_id, job_id, submitted_cv_version_id, "
                    + "status, submitted_at) values (?, ?, ?, ?, 'PENDING', now())", UUID.randomUUID(), student, jobId, cv);
        }
    }
}
