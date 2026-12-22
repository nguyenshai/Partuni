package com.partuni.company;

import java.time.Instant;
import java.util.UUID;

/** What the recruiter gets back after requesting verification. */
public record VerificationResponse(UUID id, VerificationStatus status, String businessName,
                                   String businessReference, Instant submittedAt) {

    static VerificationResponse from(VerificationRequest r) {
        return new VerificationResponse(r.getId(), r.getStatus(), r.getBusinessName(), r.getBusinessReference(),
                r.getSubmittedAt());
    }
}
