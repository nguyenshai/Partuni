package com.partuni.application.recruiter;

import com.partuni.application.domain.ApplicationStatus;
import java.time.Instant;
import java.util.UUID;

/** One row of GET /recruiter/jobs/{jobId}/applications (UC13). */
public record ApplicantSummary(UUID applicationId, String applicantName, Instant submittedAt, ApplicationStatus status) {
}
