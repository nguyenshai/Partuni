package com.partuni.cv;

import com.jayway.jsonpath.JsonPath;
import com.partuni.support.FlowIT;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** UC04 A2 rename, and BR06: a submitted application keeps the name it was sent with. */
class CVRenameIT extends FlowIT {

    private ResultActions rename(User user, String cvId, String name) throws Exception {
        return mvc.perform(patch("/cvs/" + cvId).header("Authorization", user.auth())
                .contentType(MediaType.APPLICATION_JSON).content(json("displayName", name)));
    }

    @Test
    void rename200TrimsTheName() throws Exception {
        User student = newUser("Lan", "STUDENT");
        String cv = uploadCv(student, "Old_CV.pdf");

        rename(student, cv, "  New name ")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.displayName").value("New name"))
                .andExpect(jsonPath("$.originalFilename").value("Old_CV.pdf"));
        mvc.perform(get("/cvs").header("Authorization", student.auth()))
                .andExpect(jsonPath("$[0].displayName").value("New name"));
    }

    @Test
    void rename400BlankOrTooLong() throws Exception {
        User student = newUser("Lan", "STUDENT");
        String cv = uploadCv(student, "cv.pdf");

        rename(student, cv, "   ").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.displayName").isNotEmpty());
        rename(student, cv, "a".repeat(256)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.displayName").isNotEmpty());
    }

    @Test
    void rename404OtherStudentsOrRemovedCv() throws Exception {
        User student = newUser("Lan", "STUDENT");
        String cv = uploadCv(student, "cv.pdf");

        rename(newUser("Khoa", "STUDENT"), cv, "Mine").andExpect(status().isNotFound());
        rename(student, UUID.randomUUID().toString(), "Mine").andExpect(status().isNotFound());
        mvc.perform(delete("/cvs/" + cv).header("Authorization", student.auth())).andExpect(status().isNoContent());
        rename(student, cv, "Mine").andExpect(status().isNotFound());
    }

    @Test
    void renameDoesNotChangeSubmittedApplication() throws Exception {
        User recruiter = recruiterWithCompany("Rename Co");
        String job = publishedJob(recruiter, "Barista");
        User student = newUser("Lan", "STUDENT");
        String cv = uploadCv(student, "Sent_CV.pdf");
        String body = mvc.perform(post("/jobs/" + job + "/applications").header("Authorization", student.auth())
                        .contentType(MediaType.APPLICATION_JSON).content(json("cvVersionId", cv)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String application = JsonPath.read(body, "$.applicationId");

        rename(student, cv, "Renamed later").andExpect(status().isOk());

        mvc.perform(get("/applications/" + application).header("Authorization", student.auth()))
                .andExpect(jsonPath("$.cvDisplayName").value("Sent_CV"));
        mvc.perform(get("/recruiter/applications/" + application).header("Authorization", recruiter.auth()))
                .andExpect(jsonPath("$.cv.displayName").value("Sent_CV"));
    }
}
