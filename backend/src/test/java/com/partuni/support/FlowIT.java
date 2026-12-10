package com.partuni.support;

import com.jayway.jsonpath.JsonPath;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Shared fixtures for the v1.2 flows: recruiters with jobs, students with CVs and applications, admins. */
public abstract class FlowIT extends PostgresIT {

    @Autowired
    protected JdbcTemplate jdbc;
    @Autowired
    protected PasswordEncoder passwordEncoder;

    /** A signed-in account: bearer token, id and email. */
    protected record User(String token, UUID id, String email) {
        public String auth() {
            return bearer(token);
        }
    }

    protected User newUser(String fullName, String role) throws Exception {
        String email = uniqueEmail(role.toLowerCase());
        register(fullName, email, PASSWORD, role);
        String token = login(email, PASSWORD);
        UUID id = jdbc.queryForObject("select account_id from account where email = ?", UUID.class, email);
        return new User(token, id, email);
    }

    /** Admin accounts exist only in seed data, so tests insert one directly. */
    protected User newAdmin() throws Exception {
        String email = uniqueEmail("admin");
        UUID id = UUID.randomUUID();
        jdbc.update("insert into account (account_id, email, password_hash, role, account_state, created_at) "
                + "values (?, ?, ?, 'ADMINISTRATOR', 'ACTIVE', now())", id, email, passwordEncoder.encode(PASSWORD));
        return new User(login(email, PASSWORD), id, email);
    }

    protected User recruiterWithCompany(String companyName) throws Exception {
        User r = newUser("Recruiter " + companyName, "RECRUITER");
        mvc.perform(put("/recruiter/company").header("Authorization", r.auth())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("name", companyName, "description", "A company", "city", "Ho Chi Minh City",
                                "contactEmail", "hr@company.test")))
                .andExpect(status().isOk());
        return r;
    }

    protected String publishedJob(User recruiter, String title) throws Exception {
        String body = json("title", title, "description", "Work", "skills", raw("[\"Coffee\"]"),
                "city", "Ho Chi Minh City", "employmentType", "PART_TIME", "workArrangement", "ON_SITE",
                "schedule", "Weekends",
                "deadline", Instant.now().plus(Duration.ofDays(7)).truncatedTo(ChronoUnit.MINUTES).toString());
        String created = mvc.perform(post("/recruiter/jobs").header("Authorization", recruiter.auth())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(created, "$.id");
        mvc.perform(post("/recruiter/jobs/" + id + "/publish").header("Authorization", recruiter.auth()))
                .andExpect(status().isOk());
        return id;
    }

    protected String uploadCv(User student, String filename) throws Exception {
        String body = mvc.perform(multipart("/cvs")
                        .file(new MockMultipartFile("file", filename, "application/pdf", Pdfs.valid()))
                        .header("Authorization", student.auth()))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    /** Applies with a fresh CV and returns the application id. */
    protected String applyTo(User student, String jobId) throws Exception {
        String cv = uploadCv(student, "cv.pdf");
        String body = mvc.perform(post("/jobs/" + jobId + "/applications").header("Authorization", student.auth())
                        .contentType(MediaType.APPLICATION_JSON).content(json("cvVersionId", cv, "coverNote", "Hi")))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.applicationId");
    }
}
