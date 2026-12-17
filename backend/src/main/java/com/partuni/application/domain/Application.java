package com.partuni.application.domain;

import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

/** One application per student and job (UNIQUE in the database). */
@Entity
@Table(name = "application")
public class Application {

    @Id
    @Column(name = "application_id")
    private UUID id;

    @Column(name = "student_account_id", nullable = false)
    private UUID studentAccountId;

    @Column(name = "job_id", nullable = false)
    private UUID jobId;

    @Column(name = "submitted_cv_version_id", nullable = false)
    private UUID cvVersionId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ApplicationStatus status;

    @Column(name = "submitted_at", nullable = false)
    private Instant submittedAt;

    /** Optimistic locking for future recruiter decisions (UC15). */
    @Version
    @Column(name = "version_no", nullable = false)
    private Long versionNo;

    protected Application() {
    }

    public static Application submit(UUID studentAccountId, UUID jobId, UUID cvVersionId, Instant now) {
        Application a = new Application();
        a.id = UUID.randomUUID();
        a.studentAccountId = studentAccountId;
        a.jobId = jobId;
        a.cvVersionId = cvVersionId;
        a.status = ApplicationStatus.PENDING;
        a.submittedAt = now;
        return a;
    }

    /** UC15: only a PENDING application can be decided; the @Version column stops a second concurrent decision. */
    public void decide(ApplicationStatus decision) {
        this.status = decision;
    }

    public UUID getId() {
        return id;
    }

    public UUID getStudentAccountId() {
        return studentAccountId;
    }

    public UUID getJobId() {
        return jobId;
    }

    public UUID getCvVersionId() {
        return cvVersionId;
    }

    public ApplicationStatus getStatus() {
        return status;
    }

    public Instant getSubmittedAt() {
        return submittedAt;
    }
}
