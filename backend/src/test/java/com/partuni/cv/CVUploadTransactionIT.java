package com.partuni.cv;

import com.partuni.common.storage.CVStorage;
import com.partuni.common.storage.InMemoryCVStorage;
import com.partuni.support.Pdfs;
import com.partuni.support.PostgresIT;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.net.URI;
import java.time.Instant;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The remote upload must not hold a pooled DB connection (prod pool is 5). */
@Import(CVUploadTransactionIT.RecordingStorageConfig.class)
class CVUploadTransactionIT extends PostgresIT {

    static final AtomicReference<Boolean> txActiveDuringStore = new AtomicReference<>();

    static class RecordingStorage implements CVStorage {
        private final InMemoryCVStorage delegate = new InMemoryCVStorage();

        @Override
        public String store(byte[] pdf, String originalFilename) {
            txActiveDuringStore.set(TransactionSynchronizationManager.isActualTransactionActive());
            return delegate.store(pdf, originalFilename);
        }

        @Override
        public URI signedDownloadUrl(String objectKey, Instant expiresAt) {
            return delegate.signedDownloadUrl(objectKey, expiresAt);
        }
    }

    @TestConfiguration
    static class RecordingStorageConfig {
        @Bean
        @Primary
        CVStorage recordingStorage() {
            return new RecordingStorage();
        }
    }

    @Autowired
    CVStorage storage;

    @Test
    void storageUploadRunsOutsideTheDatabaseTransaction() throws Exception {
        assertThat(storage).isInstanceOf(RecordingStorage.class);
        mvc.perform(multipart("/cvs").file(new MockMultipartFile("file", "cv.pdf", "application/pdf", Pdfs.valid()))
                        .header("Authorization", bearer(newToken("STUDENT"))))
                .andExpect(status().isCreated());

        assertThat(txActiveDuringStore.get()).isFalse();
    }
}
