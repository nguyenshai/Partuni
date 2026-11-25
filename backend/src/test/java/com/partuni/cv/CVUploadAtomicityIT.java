package com.partuni.cv;

import com.partuni.common.storage.CVStorage;
import com.partuni.support.Pdfs;
import com.partuni.support.PostgresIT;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** D5: metadata and bytes are written together, so a failed file write leaves no CV without a file. */
@Import(CVUploadAtomicityIT.FailingStorageConfig.class)
class CVUploadAtomicityIT extends PostgresIT {

    @TestConfiguration
    static class FailingStorageConfig {
        @Bean
        @Primary
        CVStorage failingStorage() {
            return new CVStorage() {
                @Override
                public void store(UUID cvVersionId, byte[] pdf) {
                    throw new IllegalStateException("simulated storage failure");
                }

                @Override
                public Optional<byte[]> load(UUID cvVersionId) {
                    return Optional.empty();
                }
            };
        }
    }

    @Autowired
    JdbcTemplate jdbc;

    @Test
    void failedFileWriteRollsBackTheCvRow() throws Exception {
        String token = newToken("STUDENT");
        int before = jdbc.queryForObject("select count(*) from cv_version", Integer.class);

        mvc.perform(multipart("/cvs").file(new MockMultipartFile("file", "cv.pdf", "application/pdf", Pdfs.valid()))
                        .header("Authorization", bearer(token)))
                .andExpect(status().isInternalServerError());

        assertThat(jdbc.queryForObject("select count(*) from cv_version", Integer.class)).isEqualTo(before);
    }
}
