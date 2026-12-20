package com.partuni.application;

import com.partuni.support.FlowIT;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** UC06 A3 and UC13 A3: optional page/size; without them the full list is returned. */
class PagingIT extends FlowIT {

    private void expectRows(User user, String url, int rows) throws Exception {
        mvc.perform(get(url).header("Authorization", user.auth()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(rows)));
    }

    private void expectBadRequest(User user, String url, String field) throws Exception {
        mvc.perform(get(url).header("Authorization", user.auth()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields." + field).isNotEmpty());
    }

    @Test
    void jobsArePaged() throws Exception {
        User recruiter = recruiterWithCompany("Paging Jobs Co");
        for (int i = 0; i < 3; i++) {
            publishedJob(recruiter, "Paged " + i);
        }
        User student = newUser("Lan", "STUDENT");
        String url = "/jobs?keyword=Paging Jobs Co";

        expectRows(student, url, 3);
        expectRows(student, url + "&page=0&size=2", 2);
        expectRows(student, url + "&page=1&size=2", 1);
        expectRows(student, url + "&page=2&size=2", 0);
        expectBadRequest(student, url + "&size=0", "size");
        expectBadRequest(student, url + "&size=51", "size");
        expectBadRequest(student, url + "&page=-1", "page");
    }

    @Test
    void applicantsArePagedAfterTheStatusFilter() throws Exception {
        User recruiter = recruiterWithCompany("Paging Applicants Co");
        String job = publishedJob(recruiter, "Barista");
        for (int i = 0; i < 3; i++) {
            User student = newUser("Student " + i, "STUDENT");
            String cv = uploadCv(student, "cv.pdf");
            mvc.perform(post("/jobs/" + job + "/applications").header("Authorization", student.auth())
                            .contentType(MediaType.APPLICATION_JSON).content(json("cvVersionId", cv)))
                    .andExpect(status().isCreated());
        }
        String url = "/recruiter/jobs/" + job + "/applications";

        expectRows(recruiter, url, 3);
        expectRows(recruiter, url + "?page=0&size=2", 2);
        expectRows(recruiter, url + "?page=1&size=2", 1);
        expectRows(recruiter, url + "?status=PENDING&page=1&size=2", 1);
        expectRows(recruiter, url + "?status=ACCEPTED&page=0&size=2", 0);
        expectBadRequest(recruiter, url + "?size=51", "size");
    }
}
