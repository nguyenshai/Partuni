package com.partuni.application.student;

import com.partuni.application.domain.HistoryEntry;
import com.partuni.application.domain.ApplicationStatus;
import com.partuni.job.domain.JobAvailability;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** GET /applications/{id}: the v1.1 fields unchanged, plus the v1.2 additions (UC10). */
public record StudentApplicationDetail(UUID applicationId, UUID jobId, String jobTitle, String companyName,
                                       ApplicationStatus status, Instant submittedAt, UUID cvVersionId,
                                       String coverNote, JobAvailability jobAvailability, String cvDisplayName,
                                       Map<String, Object> submittedProfile, List<Map<String, Object>> portfolioLinks,
                                       List<HistoryEntry> history) {
}
