package com.partuni.company;

import java.time.Instant;
import java.util.UUID;

/** One row of GET /admin/verifications. */
public record VerificationSummary(UUID id, String companyName, String businessName, VerificationStatus status,
                                  Instant submittedAt) {

    static VerificationSummary from(VerificationRequest r) {
        return new VerificationSummary(r.getId(), r.getCompanyName(), r.getBusinessName(), r.getStatus(),
                r.getSubmittedAt());
    }
}
