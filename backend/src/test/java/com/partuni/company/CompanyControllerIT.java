package com.partuni.company;

import com.partuni.support.PostgresIT;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class CompanyControllerIT extends PostgresIT {

    @org.springframework.beans.factory.annotation.Autowired
    CompanyService companyService;
    @org.springframework.beans.factory.annotation.Autowired
    org.springframework.jdbc.core.JdbcTemplate jdbc;

    private String recruiter;

    @BeforeEach
    void newRecruiter() throws Exception {
        recruiter = newToken("RECRUITER");
    }

    private ResultActions putCompany(String token, String body) throws Exception {
        return mvc.perform(put("/recruiter/company").header("Authorization", bearer(token))
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private static String validCompany() {
        return json("name", "Highlands Coffee", "description", "Coffee chain", "city", "Ho Chi Minh City",
                "contactEmail", "hr@highlands.test", "website", "https://highlands.test", "phone", "0281234567",
                "industry", "Food & Beverage");
    }

    @Test
    void getBeforeSave200NullsCompleteFalse() throws Exception {
        mvc.perform(get("/recruiter/company").header("Authorization", bearer(recruiter)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").isEmpty())
                .andExpect(jsonPath("$.description").isEmpty())
                .andExpect(jsonPath("$.city").isEmpty())
                .andExpect(jsonPath("$.contactEmail").isEmpty())
                .andExpect(jsonPath("$.complete").value(false));
    }

    @Test
    void firstPutCreates200() throws Exception {
        putCompany(recruiter, validCompany())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Highlands Coffee"))
                .andExpect(jsonPath("$.phone").value("0281234567"))
                .andExpect(jsonPath("$.industry").value("Food & Beverage"))
                .andExpect(jsonPath("$.website").value("https://highlands.test"))
                .andExpect(jsonPath("$.complete").value(true));

        mvc.perform(get("/recruiter/company").header("Authorization", bearer(recruiter)))
                .andExpect(jsonPath("$.name").value("Highlands Coffee"))
                .andExpect(jsonPath("$.complete").value(true));
    }

    @Test
    void secondPutUpdates() throws Exception {
        putCompany(recruiter, validCompany()).andExpect(status().isOk());

        putCompany(recruiter, json("name", "Highlands Coffee VN", "description", "Updated", "city", "Da Nang",
                "contactEmail", "jobs@highlands.test"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Highlands Coffee VN"))
                .andExpect(jsonPath("$.city").value("Da Nang"))
                .andExpect(jsonPath("$.website").isEmpty())
                .andExpect(jsonPath("$.phone").isEmpty())
                .andExpect(jsonPath("$.industry").isEmpty());
    }

    @Test
    void companiesAreSeparatePerRecruiter() throws Exception {
        putCompany(recruiter, validCompany()).andExpect(status().isOk());
        String other = newToken("RECRUITER");

        mvc.perform(get("/recruiter/company").header("Authorization", bearer(other)))
                .andExpect(jsonPath("$.name").isEmpty())
                .andExpect(jsonPath("$.complete").value(false));
    }

    @Test
    void missingRequiredFields400WithFields() throws Exception {
        putCompany(recruiter, json("name", "", "description", " ", "city", null, "contactEmail", "hr@highlands.test"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.name").isNotEmpty())
                .andExpect(jsonPath("$.fields.description").isNotEmpty())
                .andExpect(jsonPath("$.fields.city").isNotEmpty());
    }

    @Test
    void invalidEmail400() throws Exception {
        putCompany(recruiter, json("name", "A", "description", "B", "city", "C", "contactEmail", "hr@"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.contactEmail").isNotEmpty());
    }

    @Test
    void invalidPhone400WithFieldMessage() throws Exception {
        putCompany(recruiter, json("name", "A", "description", "B", "city", "C", "contactEmail", "a@b.test",
                "phone", "090123456"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Invalid data"))
                .andExpect(jsonPath("$.fields.phone")
                        .value("Phone must be 0 followed by 9 digits, or +84 followed by 9 digits."));
    }

    @Test
    void phoneIsStoredWithoutSeparators() throws Exception {
        putCompany(recruiter, json("name", "A", "description", "B", "city", "C", "contactEmail", "a@b.test",
                "phone", "090-123 45.67"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phone").value("0901234567"));
    }

    @Test
    void phoneAndWebsiteOptional() throws Exception {
        putCompany(recruiter, json("name", "A", "description", "B", "city", "C", "contactEmail", "a@b.test"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.complete").value(true));
    }

    @Test
    void concurrentFirstSavesCreateOneCompanyWithoutErrors() throws Exception {
        String email = uniqueEmail("race");
        register("Race", email, PASSWORD, "RECRUITER");
        java.util.UUID recruiterId = jdbc.queryForObject("select account_id from account where email = ?",
                java.util.UUID.class, email);
        CompanyRequest request = new CompanyRequest("Race Co", "Desc", "Hue", "hr@race.test", null, null, null);

        int threads = 4;
        var pool = java.util.concurrent.Executors.newFixedThreadPool(threads);
        var start = new java.util.concurrent.CountDownLatch(1);
        var results = new java.util.ArrayList<java.util.concurrent.Future<CompanyResponse>>();
        for (int i = 0; i < threads; i++) {
            results.add(pool.submit(() -> {
                start.await();
                return companyService.save(recruiterId, request);
            }));
        }
        start.countDown();
        for (var f : results) {
            org.assertj.core.api.Assertions.assertThat(f.get(30, java.util.concurrent.TimeUnit.SECONDS).name())
                    .isEqualTo("Race Co");
        }
        pool.shutdown();

        org.assertj.core.api.Assertions.assertThat(jdbc.queryForObject(
                "select count(*) from company where recruiter_account_id = ?", Integer.class, recruiterId)).isEqualTo(1);
    }

    @Test
    void studentGets403() throws Exception {
        String student = newToken("STUDENT");
        mvc.perform(get("/recruiter/company").header("Authorization", bearer(student)))
                .andExpect(status().isForbidden());
        putCompany(student, validCompany()).andExpect(status().isForbidden());
    }
}
