package com.partuni.cv;

import com.jayway.jsonpath.JsonPath;
import com.partuni.common.storage.CVStorage;
import com.partuni.common.storage.DatabaseCVStorage;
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
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** UC04 narrowed (D6): list, upload, remove, plus direct PDF download (D5, bytes in cv_file_content). */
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
    void storageIsTheDatabase() {
        assertThat(storage).isInstanceOf(DatabaseCVStorage.class);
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

        byte[] stored = jdbc.queryForObject("select content from cv_file_content where cv_version_id = ?",
                byte[].class, UUID.fromString(JsonPath.read(body, "$.id")));
        assertThat(stored).isEqualTo(pdf);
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

        assertThat(jdbc.queryForObject("select archived_at from cv_version where cv_version_id = ?",
                java.sql.Timestamp.class, UUID.fromString(id))).isNotNull();
        assertThat(storage.load(UUID.fromString(id))).isPresent();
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
    void downloadReturnsThePdfItself() throws Exception {
        byte[] pdf = Pdfs.valid();
        String body = upload(student, "Nguyễn CV.pdf", pdf, null).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(body, "$.id");

        byte[] downloaded = mvc.perform(get("/cvs/" + id + "/download").header("Authorization", bearer(student)))
                .andExpect(status().isOk())
                .andExpect(content().contentType("application/pdf"))
                .andExpect(header().string("Content-Disposition", containsString("attachment")))
                .andExpect(header().string("Content-Disposition", containsString("filename*=UTF-8''")))
                .andReturn().getResponse().getContentAsByteArray();
        assertThat(downloaded).isEqualTo(pdf);
    }

    @Test
    void downloadOfRemovedCv404() throws Exception {
        String id = uploadOk(student, "cv.pdf");
        mvc.perform(delete("/cvs/" + id).header("Authorization", bearer(student))).andExpect(status().isNoContent());
        mvc.perform(get("/cvs/" + id + "/download").header("Authorization", bearer(student)))
                .andExpect(status().isNotFound());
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
