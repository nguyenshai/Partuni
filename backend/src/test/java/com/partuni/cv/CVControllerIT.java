package com.partuni.cv;

import com.jayway.jsonpath.JsonPath;
import com.partuni.common.storage.CVStorage;
import com.partuni.common.storage.InMemoryCVStorage;
import com.partuni.support.Pdfs;
import com.partuni.support.PostgresIT;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.ResultActions;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** UC04 narrowed (D6): list, upload, remove, plus signed download (D5). Storage is in-memory here. */
class CVControllerIT extends PostgresIT {

    @Autowired
    CVStorage storage;
    @Autowired
    JdbcTemplate jdbc;

    private String student;

    @BeforeEach
    void newStudent() throws Exception {
        student = newToken("STUDENT");
    }

    private ResultActions upload(String token, String filename, byte[] bytes, String displayName) throws Exception {
        var req = multipart("/cvs").file(new MockMultipartFile("file", filename, "application/pdf", bytes))
                .header("Authorization", bearer(token));
        if (displayName != null) {
            req.param("displayName", displayName);
        }
        return mvc.perform(req);
    }

    private String uploadOk(String token, String filename) throws Exception {
        String body = upload(token, filename, Pdfs.valid(), null).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    @Test
    void storageIsInMemoryInTests() {
        assertThat(storage).isInstanceOf(InMemoryCVStorage.class);
    }

    @Test
    void upload201DefaultsDisplayNameAndStoresFile() throws Exception {
        byte[] pdf = Pdfs.valid();
        String body = upload(student, "Nguyen_Van_An_CV.PDF", pdf, null)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.displayName").value("Nguyen_Van_An_CV"))
                .andExpect(jsonPath("$.originalFilename").value("Nguyen_Van_An_CV.PDF"))
                .andExpect(jsonPath("$.sizeBytes").value(pdf.length))
                .andExpect(jsonPath("$.uploadedAt").isNotEmpty())
                .andReturn().getResponse().getContentAsString();

        String key = jdbc.queryForObject("select private_object_key from cv_version where cv_version_id = ?",
                String.class, UUID.fromString(JsonPath.read(body, "$.id")));
        assertThat(((InMemoryCVStorage) storage).contains(key)).isTrue();
    }

    @Test
    void uploadWithDisplayName() throws Exception {
        upload(student, "cv.pdf", Pdfs.valid(), "  Barista CV  ")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.displayName").value("Barista CV"));
    }

    @Test
    void uploadInvalidFiles400WithReason() throws Exception {
        upload(student, "notes.txt", "plain text".getBytes(), null)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.file").isNotEmpty());
        upload(student, "locked.pdf", Pdfs.passwordProtected(), null)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("password")));
        upload(student, "big.pdf", Pdfs.ofSize(10 * 1024 * 1024 + 1), null)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("10 MB")));
        mvc.perform(get("/cvs").header("Authorization", bearer(student))).andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void uploadWithoutFile400() throws Exception {
        mvc.perform(multipart("/cvs").header("Authorization", bearer(student)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.file").isNotEmpty());
    }

    @Test
    void listShowsOnlyOwnNonArchivedNewestFirst() throws Exception {
        String first = uploadOk(student, "first.pdf");
        String second = uploadOk(student, "second.pdf");
        String removed = uploadOk(student, "removed.pdf");
        mvc.perform(delete("/cvs/" + removed).header("Authorization", bearer(student))).andExpect(status().isNoContent());
        uploadOk(newToken("STUDENT"), "someone-else.pdf");

        mvc.perform(get("/cvs").header("Authorization", bearer(student)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].id").value(second))
                .andExpect(jsonPath("$[1].id").value(first));
    }

    @Test
    void deleteSetsArchivedAndKeepsFile() throws Exception {
        String id = uploadOk(student, "cv.pdf");
        mvc.perform(delete("/cvs/" + id).header("Authorization", bearer(student))).andExpect(status().isNoContent());

        var row = jdbc.queryForMap("select archived_at, private_object_key from cv_version where cv_version_id = ?",
                UUID.fromString(id));
        assertThat(row.get("archived_at")).isNotNull();
        assertThat(((InMemoryCVStorage) storage).contains((String) row.get("private_object_key"))).isTrue();
    }

    @Test
    void deleteAgain404() throws Exception {
        String id = uploadOk(student, "cv.pdf");
        mvc.perform(delete("/cvs/" + id).header("Authorization", bearer(student))).andExpect(status().isNoContent());
        mvc.perform(delete("/cvs/" + id).header("Authorization", bearer(student))).andExpect(status().isNotFound());
    }

    @Test
    void deleteOthersCv404() throws Exception {
        String id = uploadOk(student, "cv.pdf");
        mvc.perform(delete("/cvs/" + id).header("Authorization", bearer(newToken("STUDENT"))))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/cvs/" + UUID.randomUUID()).header("Authorization", bearer(student)))
                .andExpect(status().isNotFound());
    }

    @Test
    void downloadReturnsUrlAndExpiresAt() throws Exception {
        String id = uploadOk(student, "cv.pdf");
        mvc.perform(get("/cvs/" + id + "/download").header("Authorization", bearer(student)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.url").isNotEmpty())
                .andExpect(jsonPath("$.expiresAt").isNotEmpty());
    }

    @Test
    void downloadOthers404() throws Exception {
        String id = uploadOk(student, "cv.pdf");
        mvc.perform(get("/cvs/" + id + "/download").header("Authorization", bearer(newToken("STUDENT"))))
                .andExpect(status().isNotFound());
    }

    @Test
    void recruiter403() throws Exception {
        mvc.perform(get("/cvs").header("Authorization", bearer(newToken("RECRUITER")))).andExpect(status().isForbidden());
    }
}
