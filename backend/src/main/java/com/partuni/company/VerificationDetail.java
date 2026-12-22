package com.partuni.company;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * GET /admin/verifications/{id}: the request, the company profile to compare it with, the {@code version}
 * to send back with the decision, and every request of this company (newest first, this one included).
 */
public record VerificationDetail(UUID id, String companyName, String businessName, String businessReference,
                                 VerificationStatus status, String reviewNote, String reviewerEmail,
                                 Instant submittedAt, Instant reviewedAt, long version, CompanyInfo company,
                                 List<HistoryEntry> history) {

    public record CompanyInfo(String name, String description, String city, String contactEmail, String website,
                              String phone, String industry) {
    }

    public record HistoryEntry(UUID id, VerificationStatus status, String businessName, String reviewNote,
                               Instant submittedAt, Instant reviewedAt) {
    }
}
