package com.partuni.job.student;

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
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** UC06–UC08. Every test uses its own city or keyword, because all ITs share one database. */
class JobSearchControllerIT extends PostgresIT {

    @Autowired
    JdbcTemplate jdbc;

    private String recruiter;
    private String student;
    private String city;

    @BeforeEach
    void setUp() throws Exception {
        recruiter = newToken("RECRUITER");
        mvc.perform(put("/recruiter/company").header("Authorization", bearer(recruiter))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("name", "Phuc Long Tea", "description", "Tea chain", "city", "Ho Chi Minh City",
                                "contactEmail", "hr@phuclong.test", "industry", "Food & Beverage")))
                .andExpect(status().isOk());
        student = newToken("STUDENT");
        city = "City-" + UUID.randomUUID().toString().substring(0, 8);
    }

    private static String deadline(int days) {
        return Instant.now().plus(Duration.ofDays(days)).truncatedTo(ChronoUnit.MINUTES).toString();
    }

    private String job(String title, String jobCity, String skillsJson, Long min, Long max, String description) {
        return json("title", title, "description", description, "skills", raw(skillsJson), "city", jobCity,
                "employmentType", "PART_TIME", "workArrangement", "ON_SITE", "schedule", "Weekends",
                "deadline", deadline(7), "salaryMin", min, "salaryMax", max);
    }

    private String hourlyJob(String title, Long min, Long max) {
        return json("title", title, "description", "d", "skills", raw("[\"x\"]"), "city", city,
                "employmentType", "PART_TIME", "workArrangement", "ON_SITE", "schedule", "Weekends",
                "deadline", deadline(7), "salaryMin", min, "salaryMax", max, "payPeriod", "HOUR");
    }

    private String slotJob(String title, String slotsJson) {
        return json("title", title, "description", "d", "skills", raw("[\"x\"]"), "city", city,
                "employmentType", "PART_TIME", "workArrangement", "ON_SITE", "schedule", "Weekends",
                "deadline", deadline(7), "slots", raw(slotsJson));
    }

    private String publish(String body) throws Exception {
        String created = mvc.perform(post("/recruiter/jobs").header("Authorization", bearer(recruiter))
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(created, "$.id");
        mvc.perform(post("/recruiter/jobs/" + id + "/publish").header("Authorization", bearer(recruiter)))
                .andExpect(status().isOk());
        return id;
    }

    private String publishSimple(String title) throws Exception {
        return publish(job(title, city, "[\"Java\"]", 3_000_000L, 5_000_000L, "Simple job"));
    }

    private ResultActions search(String... params) throws Exception {
        var req = get("/jobs").header("Authorization", bearer(student));
        for (int i = 0; i < params.length; i += 2) {
            req.param(params[i], params[i + 1]);
        }
        return mvc.perform(req).andExpect(status().isOk());
    }

    private List<String> idsFor(String... params) throws Exception {
        return JsonPath.read(search(params).andReturn().getResponse().getContentAsString(), "$[*].id");
    }

    @Test
    void cityAndKeywordIgnoreVietnameseDiacritics() throws Exception {
        String tag = city.substring(5);
        String id = publish(job("Gia sư Tiếng Anh " + tag, "Đà Lạt " + tag, "[\"x\"]", null, null, "d"));

        assertThat(idsFor("city", "Da Lat " + tag)).containsExactly(id);
        assertThat(idsFor("city", "đà lạt " + tag)).containsExactly(id);
        assertThat(idsFor("keyword", "gia su tieng anh " + tag)).containsExactly(id);
        assertThat(idsFor("city", "Da Nang " + tag)).isEmpty();
    }

    @Test
    void summaryHasContractFields() throws Exception {
        String id = publish(job("Barista", city, "[\"Coffee\",\"English\"]", 3_000_000L, 5_000_000L, "Make coffee"));
        search("city", city)
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].id").value(id))
                .andExpect(jsonPath("$[0].title").value("Barista"))
                .andExpect(jsonPath("$[0].companyName").value("Phuc Long Tea"))
                .andExpect(jsonPath("$[0].city").value(city))
                .andExpect(jsonPath("$[0].employmentType").value("PART_TIME"))
                .andExpect(jsonPath("$[0].workArrangement").value("ON_SITE"))
                .andExpect(jsonPath("$[0].salary").value("3.000.000 - 5.000.000 VND/tháng"))
                .andExpect(jsonPath("$[0].salaryMin").value(3000000))
                .andExpect(jsonPath("$[0].salaryMax").value(5000000))
                .andExpect(jsonPath("$[0].deadline").isNotEmpty())
                .andExpect(jsonPath("$[0].postedAt").isNotEmpty())
                .andExpect(jsonPath("$[0].skills", contains("Coffee", "English")))
                .andExpect(jsonPath("$[0].description").doesNotExist());
    }

    @Test
    void onlyOpenJobsListed() throws Exception {
        String open = publishSimple("Open");
        String closed = publishSimple("Closed");
        mvc.perform(post("/recruiter/jobs/" + closed + "/close").header("Authorization", bearer(recruiter)))
                .andExpect(status().isOk());
        String expired = publishSimple("Expired");
        jdbc.update("update job_posting set deadline_at = now() - interval '1 minute' where job_id = ?", UUID.fromString(expired));
        String hidden = publishSimple("Hidden");
        jdbc.update("update job_posting set visibility = 'HIDDEN' where job_id = ?", UUID.fromString(hidden));
        mvc.perform(post("/recruiter/jobs").header("Authorization", bearer(recruiter))
                .contentType(MediaType.APPLICATION_JSON).content(job("Draft", city, "[\"Java\"]", null, null, "d")));

        assertIds(idsFor("city", city), open);
    }

    @Test
    void suspendedOwnersJobsAreExcluded() throws Exception {
        String id = publishSimple("Owner suspended");
        jdbc.update("update account set account_state = 'SUSPENDED' where account_id = (select c.recruiter_account_id "
                + "from company c join job_posting j on j.company_id = c.company_id where j.job_id = ?)", UUID.fromString(id));

        assertIds(idsFor("city", city));
    }

    @Test
    void newestPostedFirstAndReopenKeepsOrder() throws Exception {
        String first = publishSimple("First");
        String second = publishSimple("Second");
        mvc.perform(post("/recruiter/jobs/" + first + "/close").header("Authorization", bearer(recruiter)));
        mvc.perform(post("/recruiter/jobs/" + first + "/reopen").header("Authorization", bearer(recruiter))
                        .contentType(MediaType.APPLICATION_JSON).content(json("deadline", deadline(9))))
                .andExpect(status().isOk());

        search("city", city).andExpect(jsonPath("$[*].id", contains(second, first)));
    }

    @Test
    void keywordMatchesTitleCompanyDescriptionIgnoringCase() throws Exception {
        String token = "kw" + UUID.randomUUID().toString().substring(0, 6);
        String inTitle = publish(job("Barista " + token.toUpperCase(), city, "[\"Java\"]", null, null, "plain"));
        String inDescription = publish(job("Cashier", city, "[\"Java\"]", null, null, "Needs " + token + " skills"));
        publish(job("Unrelated", city, "[\"Java\"]", null, null, "nothing"));

        assertIds(idsFor("keyword", token), inTitle, inDescription);
        // Company name match: all three jobs in this city belong to "Phuc Long Tea".
        assertThat2(idsFor("keyword", "phuc LONG", "city", city), 3);
    }

    @Test
    void keywordWildcardsAreLiteral() throws Exception {
        publishSimple("Plain title");
        assertIds(idsFor("keyword", "%", "city", city));
    }

    @Test
    void cityExactIgnoreCase() throws Exception {
        String id = publishSimple("Any");
        assertIds(idsFor("city", city.toUpperCase()), id);
        assertIds(idsFor("city", city.substring(0, 6)));
    }

    @Test
    void skillsAllMustMatchIgnoringCase() throws Exception {
        String both = publish(job("Both", city, "[\"Java\",\"SQL\"]", null, null, "d"));
        publish(job("Java only", city, "[\"Java\"]", null, null, "d"));

        assertIds(idsFor("city", city, "skills", "java,sql"), both);
        assertThat2(idsFor("city", city, "skills", "JAVA"), 2);
    }

    @Test
    void salaryOverlapBothBounds() throws Exception {
        String low = publish(job("Low", city, "[\"x\"]", 1_000_000L, 2_000_000L, "d"));
        String mid = publish(job("Mid", city, "[\"x\"]", 3_000_000L, 5_000_000L, "d"));
        String high = publish(job("High", city, "[\"x\"]", 8_000_000L, 9_000_000L, "d"));
        String onlyMin = publish(job("OnlyMin", city, "[\"x\"]", 4_000_000L, null, "d"));
        publish(job("NoSalary", city, "[\"x\"]", null, null, "d"));

        assertIds(idsFor("city", city, "salaryMin", "2000000", "salaryMax", "4000000"), low, mid, onlyMin);
        assertIds(idsFor("city", city, "salaryMin", "6000000", "salaryMax", "10000000"), high);
        assertThat2(idsFor("city", city), 5);
    }

    @Test
    void salaryMinOnlyAndMaxOnly() throws Exception {
        String low = publish(job("Low", city, "[\"x\"]", 1_000_000L, 2_000_000L, "d"));
        String high = publish(job("High", city, "[\"x\"]", 8_000_000L, 9_000_000L, "d"));
        String onlyMax = publish(job("OnlyMax", city, "[\"x\"]", null, 6_000_000L, "d"));
        publish(job("NoSalary", city, "[\"x\"]", null, null, "d"));

        assertIds(idsFor("city", city, "salaryMin", "5000000"), high, onlyMax);
        assertIds(idsFor("city", city, "salaryMax", "6000000"), low, onlyMax);
    }

    @Test
    void salaryFilterWithoutPayPeriodMatchesMonthlyJobsOnly() throws Exception {
        String monthly = publish(job("Monthly", city, "[\"x\"]", 4_000_000L, 6_000_000L, "d"));
        publish(hourlyJob("Hourly", 30_000L, 50_000L));

        assertIds(idsFor("city", city, "salaryMin", "1"), monthly);
    }

    @Test
    void salaryFilterWithHourPayPeriodMatchesHourlyJobsOnly() throws Exception {
        publish(job("Monthly", city, "[\"x\"]", 4_000_000L, 6_000_000L, "d"));
        String hourly = publish(hourlyJob("Hourly", 30_000L, 50_000L));

        assertIds(idsFor("city", city, "salaryMin", "20000", "salaryMax", "60000", "payPeriod", "HOUR"), hourly);
    }

    @Test
    void payPeriodAloneDoesNotFilter() throws Exception {
        publish(job("Monthly", city, "[\"x\"]", 4_000_000L, 6_000_000L, "d"));
        publish(hourlyJob("Hourly", 30_000L, 50_000L));
        publish(job("NoSalary", city, "[\"x\"]", null, null, "d"));

        assertThat2(idsFor("city", city, "payPeriod", "HOUR"), 3);
    }

    @Test
    void unknownPayPeriod400() throws Exception {
        mvc.perform(get("/jobs").header("Authorization", bearer(student)).param("payPeriod", "WEEK"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.payPeriod").isNotEmpty());
    }

    @Test
    void jobSavedWithoutPayPeriodIsMonthlyAndShowsPerMonthText() throws Exception {
        String id = publish(job("Old client", city, "[\"x\"]", 3_000_000L, 5_000_000L, "d"));

        mvc.perform(get("/jobs/" + id).header("Authorization", bearer(student)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.payPeriod").value("MONTH"))
                .andExpect(jsonPath("$.salary").value("3.000.000 - 5.000.000 VND/tháng"));
    }

    @Test
    void hourlyJobShowsPerHourTextInListAndDetail() throws Exception {
        String id = publish(hourlyJob("Hourly text", 30_000L, 50_000L));

        mvc.perform(get("/jobs/" + id).header("Authorization", bearer(student)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.payPeriod").value("HOUR"))
                .andExpect(jsonPath("$.salary").value("30.000 - 50.000 VND/giờ"));
        search("city", city).andExpect(jsonPath("$[0].payPeriod").value("HOUR"))
                .andExpect(jsonPath("$[0].salary").value("30.000 - 50.000 VND/giờ"));
    }

    @Test
    void slotFilterMatchesJobsWhoseEverySlotIsInsideTheSelection() throws Exception {
        String saturday = publish(slotJob("Saturday", "[\"SAT_MORNING\"]"));
        String sundayToo = publish(slotJob("Both days", "[\"SAT_MORNING\",\"SUN_MORNING\"]"));
        publish(slotJob("Saturday and Monday", "[\"SAT_MORNING\",\"MON_EVENING\"]"));
        publish(slotJob("No slots", "[]"));

        assertIds(idsFor("city", city, "slots", "SAT_MORNING,SUN_MORNING"), saturday, sundayToo);
        assertIds(idsFor("city", city, "slots", "SAT_MORNING"), saturday);
    }

    @Test
    void jobsWithoutSlotsMatchNoSlotFilterButEveryUnfilteredSearch() throws Exception {
        publish(slotJob("No slots", "[]"));
        publish(slotJob("Saturday", "[\"SAT_MORNING\"]"));

        assertThat2(idsFor("city", city, "slots", "SAT_MORNING,SAT_AFTERNOON,SUN_MORNING"), 1);
        assertThat2(idsFor("city", city), 2);
    }

    @Test
    void slotFilterCombinesWithOtherFilters() throws Exception {
        String match = publish(slotJob("Match", "[\"SAT_MORNING\"]"));
        publish(json("title", "Other city", "description", "d", "skills", raw("[\"x\"]"), "city", city + "-other",
                "employmentType", "PART_TIME", "workArrangement", "ON_SITE", "schedule", "Weekends",
                "deadline", deadline(7), "slots", raw("[\"SAT_MORNING\"]")));

        assertIds(idsFor("city", city, "slots", "SAT_MORNING"), match);
    }

    @Test
    void unknownSlot400() throws Exception {
        mvc.perform(get("/jobs").header("Authorization", bearer(student)).param("slots", "XXX"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.slots").isNotEmpty());
    }

    @Test
    void detailShowsTheSlotsInDayOrder() throws Exception {
        String id = publish(slotJob("With slots", "[\"SUN_MORNING\",\"MON_EVENING\"]"));
        String none = publish(slotJob("Without slots", "[]"));

        mvc.perform(get("/jobs/" + id).header("Authorization", bearer(student)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slots").value(contains("MON_EVENING", "SUN_MORNING")));
        mvc.perform(get("/jobs/" + none).header("Authorization", bearer(student)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slots").isEmpty());
    }

    @Test
    void salaryMinGreaterThanMax400() throws Exception {
        mvc.perform(get("/jobs").header("Authorization", bearer(student))
                        .param("salaryMin", "5000000").param("salaryMax", "1000000"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.salaryMin").isNotEmpty());
    }

    @Test
    void detailOfOpenJob() throws Exception {
        String id = publish(job("Barista", city, "[\"Coffee\"]", 3_000_000L, null, "Make coffee"));
        mvc.perform(get("/jobs/" + id).header("Authorization", bearer(student)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id))
                .andExpect(jsonPath("$.description").value("Make coffee"))
                .andExpect(jsonPath("$.schedule").value("Weekends"))
                .andExpect(jsonPath("$.state").value("PUBLISHED"))
                .andExpect(jsonPath("$.visibility").value("VISIBLE"))
                .andExpect(jsonPath("$.salaryMax").isEmpty())
                .andExpect(jsonPath("$.salary").value("Từ 3.000.000 VND/tháng"))
                .andExpect(jsonPath("$.companyIndustry").value("Food & Beverage"))
                .andExpect(jsonPath("$.acceptingApplications").value(true))
                .andExpect(jsonPath("$.myApplicationId").isEmpty());
    }

    @Test
    void detailOfClosedJobReturnedNotAccepting() throws Exception {
        String id = publishSimple("Closed");
        mvc.perform(post("/recruiter/jobs/" + id + "/close").header("Authorization", bearer(recruiter)));
        mvc.perform(get("/jobs/" + id).header("Authorization", bearer(student)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.state").value("CLOSED"))
                .andExpect(jsonPath("$.acceptingApplications").value(false));
    }

    @Test
    void detailOfSuspendedOwnersJobNotAccepting() throws Exception {
        String id = publishSimple("Suspended owner");
        jdbc.update("update account set account_state = 'SUSPENDED' where account_id = (select c.recruiter_account_id "
                + "from company c join job_posting j on j.company_id = c.company_id where j.job_id = ?)", UUID.fromString(id));
        mvc.perform(get("/jobs/" + id).header("Authorization", bearer(student)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.acceptingApplications").value(false));
    }

    @Test
    void detailUnknown404() throws Exception {
        mvc.perform(get("/jobs/" + UUID.randomUUID()).header("Authorization", bearer(student)))
                .andExpect(status().isNotFound());
    }

    @Test
    void draftIsNotVisibleToStudents404() throws Exception {
        String created = mvc.perform(post("/recruiter/jobs").header("Authorization", bearer(recruiter))
                        .contentType(MediaType.APPLICATION_JSON).content(json("title", "Secret draft")))
                .andReturn().getResponse().getContentAsString();
        mvc.perform(get("/jobs/" + JsonPath.read(created, "$.id")).header("Authorization", bearer(student)))
                .andExpect(status().isNotFound());
    }

    @Test
    void recruiterCalling403() throws Exception {
        mvc.perform(get("/jobs").header("Authorization", bearer(recruiter))).andExpect(status().isForbidden());
    }

    private static void assertIds(List<String> actual, String... expected) {
        org.assertj.core.api.Assertions.assertThat(actual).containsExactlyInAnyOrder(expected);
    }

    private static void assertThat2(List<String> actual, int size) {
        org.assertj.core.api.Assertions.assertThat(actual).hasSize(size);
    }
}
