package com.partuni.common.storage;

import java.util.Optional;
import java.util.UUID;

/**
 * Private storage for CV PDFs (D5). Only the backend reads and writes it; downloads go through a
 * permission check in the service. Moving to another file store later only means a new implementation.
 */
public interface CVStorage {

    /** Stores the bytes of one CV version. Joins the caller's transaction. */
    void store(UUID cvVersionId, byte[] pdf);

    /** The stored bytes, or empty if nothing was stored for this version. */
    Optional<byte[]> load(UUID cvVersionId);
}
