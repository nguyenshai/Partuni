package com.partuni.application.student;

import com.partuni.application.domain.ApplicationStatus;
import com.partuni.job.domain.JobAvailability;

import java.time.Instant;
import java.util.UUID;

/** One row of GET /applications (UC10). */
public record ApplicationListItem(UUID applicationId, UUID jobId, String jobTitle, String companyName,
                                  ApplicationStatus status, Instant submittedAt, JobAvailability jobAvailability) {
}
