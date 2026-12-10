package com.partuni.profile;

import com.partuni.support.FlowIT;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** UC03 Manage student profile (api.md v1.2). */
class ProfileControllerIT extends FlowIT {

    private User student;

    @BeforeEach
    void setUp() throws Exception {
        student = newUser("Nguyen Van An", "STUDENT");
    }

    private ResultActions putProfile(String body) throws Exception {
        return mvc.perform(put("/profile").header("Authorization", student.auth())
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private static String fullBody(String links) {
        return json("fullName", "Nguyen Van An", "contactEmail", "an@pu.test", "phone", "090 123 4567",
                "education", "HCMUS", "skills", "Java, SQL", "experience", "Barista", "availability", "Weekends",
                "portfolioLinks", raw(links));
    }

    @Test
    void getReturnsRegistrationProfile() throws Exception {
        mvc.perform(get("/profile").header("Authorization", student.auth()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Nguyen Van An"))
                .andExpect(jsonPath("$.contactEmail").value(student.email()))
                .andExpect(jsonPath("$.phone").isEmpty())
                .andExpect(jsonPath("$.portfolioLinks").isEmpty())
                .andExpect(jsonPath("$.complete").value(true));
    }

    @Test
    void putReplacesEverythingAndNormalizesPhone() throws Exception {
        putProfile(fullBody("[{\"label\":\"GitHub\",\"url\":\"https://github.com/an\"},"
                + "{\"label\":\"Blog\",\"url\":\"http://an.dev\"}]"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phone").value("0901234567"))
                .andExpect(jsonPath("$.portfolioLinks.length()").value(2))
                .andExpect(jsonPath("$.portfolioLinks[0].label").value("GitHub"))
                .andExpect(jsonPath("$.complete").value(true));

        putProfile(json("fullName", "An Nguyen", "contactEmail", "an2@pu.test",
                "portfolioLinks", raw("[{\"label\":\"Site\",\"url\":\"https://an.site\"}]")))
                .andExpect(status().isOk());

        mvc.perform(get("/profile").header("Authorization", student.auth()))
                .andExpect(jsonPath("$.fullName").value("An Nguyen"))
                .andExpect(jsonPath("$.phone").isEmpty())
                .andExpect(jsonPath("$.education").isEmpty())
                .andExpect(jsonPath("$.portfolioLinks.length()").value(1))
                .andExpect(jsonPath("$.portfolioLinks[0].label").value("Site"));
    }

    @Test
    void invalidFieldsAre400AndNothingIsSaved() throws Exception {
        putProfile(json("fullName", " ", "contactEmail", "not-an-email", "phone", "12345",
                "portfolioLinks", raw("[{\"label\":\"ok\",\"url\":\"https://ok.test\"},{\"label\":\"\",\"url\":\"ftp://x\"}]")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.fullName").isNotEmpty())
                .andExpect(jsonPath("$.fields.contactEmail").isNotEmpty())
                .andExpect(jsonPath("$.fields.phone").isNotEmpty())
                .andExpect(jsonPath("$.fields['portfolioLinks[1].label']").isNotEmpty())
                .andExpect(jsonPath("$.fields['portfolioLinks[1].url']").isNotEmpty());

        mvc.perform(get("/profile").header("Authorization", student.auth()))
                .andExpect(jsonPath("$.fullName").value("Nguyen Van An"))
                .andExpect(jsonPath("$.portfolioLinks").isEmpty());
    }

    @Test
    void tooManyLinksAndLongTextAre400() throws Exception {
        StringBuilder links = new StringBuilder("[");
        for (int i = 0; i < 11; i++) {
            links.append(i > 0 ? "," : "").append("{\"label\":\"L").append(i).append("\",\"url\":\"https://x.test\"}");
        }
        putProfile(json("fullName", "An", "contactEmail", "an@pu.test", "skills", "x".repeat(2001),
                "portfolioLinks", raw(links.append("]").toString())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.portfolioLinks").isNotEmpty())
                .andExpect(jsonPath("$.fields.skills").isNotEmpty());
    }

    @Test
    void earlierApplicationsKeepTheirSnapshot() throws Exception {
        User recruiter = recruiterWithCompany("Snapshot Co");
        String job = publishedJob(recruiter, "Barista");
        String application = applyTo(student, job);

        putProfile(json("fullName", "Changed Name", "contactEmail", "changed@pu.test")).andExpect(status().isOk());

        mvc.perform(get("/applications/" + application).header("Authorization", student.auth()))
                .andExpect(jsonPath("$.submittedProfile.fullName").value("Nguyen Van An"));
    }

    @Test
    void recruiterGets403AndNoTokenGets401() throws Exception {
        User recruiter = newUser("R", "RECRUITER");
        mvc.perform(get("/profile").header("Authorization", recruiter.auth())).andExpect(status().isForbidden());
        mvc.perform(get("/profile")).andExpect(status().isUnauthorized());
    }

    @Test
    void portfolioOrderIsKept() throws Exception {
        putProfile(fullBody("[{\"label\":\"B\",\"url\":\"https://b.test\"},{\"label\":\"A\",\"url\":\"https://a.test\"}]"))
                .andExpect(status().isOk());
        String body = mvc.perform(get("/profile").header("Authorization", student.auth()))
                .andReturn().getResponse().getContentAsString();
        assertThat(body.indexOf("\"B\"")).isLessThan(body.indexOf("\"A\""));
    }
}
