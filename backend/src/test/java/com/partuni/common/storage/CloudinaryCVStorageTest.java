package com.partuni.common.storage;

import com.cloudinary.Cloudinary;
import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

/** URL signing happens locally in the SDK, so no network or credentials are needed. */
class CloudinaryCVStorageTest {

    @Test
    void signedUrlExpiresAtTheInstantTheApiReports() {
        CloudinaryCVStorage storage = new CloudinaryCVStorage(new Cloudinary("cloudinary://123:secret@demo"));
        Instant expiresAt = Instant.parse("2026-11-24T10:05:00Z");

        String url = storage.signedDownloadUrl("partuni/cv/x.pdf", expiresAt).toString();

        assertThat(url).contains("expires_at=" + expiresAt.getEpochSecond());
    }
}
