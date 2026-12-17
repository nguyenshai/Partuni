package com.partuni.application.student;

import com.partuni.application.domain.ApplicationStatus;
import com.partuni.application.domain.Application;
import java.time.Instant;
import java.util.UUID;

/** Response of POST /jobs/{jobId}/applications (201 new, 200 existing). */
public record ApplicationResponse(UUID applicationId, UUID jobId, ApplicationStatus status, Instant submittedAt) {

    static ApplicationResponse from(Application a) {
        return new ApplicationResponse(a.getId(), a.getJobId(), a.getStatus(), a.getSubmittedAt());
    }
}
