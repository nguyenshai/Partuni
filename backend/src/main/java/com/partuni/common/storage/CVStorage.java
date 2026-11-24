package com.partuni.common.storage;

import java.net.URI;
import java.time.Instant;

/**
 * Private storage for CV PDFs (database.md §6). Only the backend reads and writes it; the app only
 * ever gets a short-lived signed URL after the service has checked permission (D5).
 */
public interface CVStorage {

    /** Stores the bytes privately and returns the object key to keep in cv_version.private_object_key. */
    String store(byte[] pdf, String originalFilename);

    /** A URL that grants read access to the object until {@code expiresAt}. */
    URI signedDownloadUrl(String objectKey, Instant expiresAt);
}
