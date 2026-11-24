package com.partuni.application;

import java.time.Instant;
import java.util.UUID;

/** GET /applications/{id} for the owning student. */
public record ApplicationSummary(UUID applicationId, UUID jobId, String jobTitle, String companyName,
                                 ApplicationStatus status, Instant submittedAt, UUID cvVersionId, String coverNote) {
}
