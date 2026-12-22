package com.partuni.company;

import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

/** One request to verify a company (UC11 A2, UC19). Decided once; a resubmission is a new row. */
@Entity
@Table(name = "company_verification")
public class VerificationRequest {

    @Id
    @Column(name = "verification_id")
    private UUID id;

    @Column(name = "company_id", nullable = false)
    private UUID companyId;

    /** The company name when the request was made or last renamed while PENDING. */
    @Column(name = "company_name", nullable = false, length = 200)
    private String companyName;

    @Column(name = "business_name", nullable = false, length = 200)
    private String businessName;

    @Column(name = "business_reference", nullable = false, length = 100)
    private String businessReference;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private VerificationStatus status;

    @Column(name = "review_note", columnDefinition = "text")
    private String reviewNote;

    @Column(name = "reviewer_account_id")
    private UUID reviewerAccountId;

    @Column(name = "submitted_at", nullable = false)
    private Instant submittedAt;

    @Column(name = "reviewed_at")
    private Instant reviewedAt;

    /** Optimistic lock: the admin sends the version they read, so a decision on stale data is refused. */
    @Version
    @Column(name = "version_no", nullable = false)
    private Long version;

    protected VerificationRequest() {
    }

    VerificationRequest(UUID companyId, String companyName, String businessName, String businessReference,
                        Instant submittedAt) {
        this.id = UUID.randomUUID();
        this.companyId = companyId;
        this.companyName = companyName;
        this.businessName = businessName;
        this.businessReference = businessReference;
        this.status = VerificationStatus.PENDING;
        this.submittedAt = submittedAt;
    }

    void decide(VerificationStatus decision, String note, UUID reviewerId, Instant now) {
        this.status = decision;
        this.reviewNote = note;
        this.reviewerAccountId = reviewerId;
        this.reviewedAt = now;
    }

    void renamedTo(String newCompanyName) {
        this.companyName = newCompanyName;
    }

    public UUID getId() {
        return id;
    }

    public UUID getCompanyId() {
        return companyId;
    }

    public String getCompanyName() {
        return companyName;
    }

    public String getBusinessName() {
        return businessName;
    }

    public String getBusinessReference() {
        return businessReference;
    }

    public VerificationStatus getStatus() {
        return status;
    }

    public String getReviewNote() {
        return reviewNote;
    }

    public UUID getReviewerAccountId() {
        return reviewerAccountId;
    }

    public Instant getSubmittedAt() {
        return submittedAt;
    }

    public Instant getReviewedAt() {
        return reviewedAt;
    }

    public Long getVersion() {
        return version;
    }
}
