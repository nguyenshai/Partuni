package com.partuni.admin;

import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

/** Audit row for one hide or restore of a job posting (UC18, BR12). Never changed once written. */
@Entity
@Table(name = "job_moderation")
public class JobModeration {

    public enum Action { HIDE, RESTORE }

    @Id
    @Column(name = "moderation_id")
    private UUID id;

    @Column(name = "job_id", nullable = false)
    private UUID jobId;

    @Column(name = "admin_account_id", nullable = false)
    private UUID adminAccountId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Action action;

    @Column(nullable = false, columnDefinition = "text")
    private String reason;

    @Column(name = "changed_at", nullable = false)
    private Instant changedAt;

    protected JobModeration() {
    }

    public JobModeration(UUID jobId, UUID adminAccountId, Action action, String reason, Instant changedAt) {
        this.id = UUID.randomUUID();
        this.jobId = jobId;
        this.adminAccountId = adminAccountId;
        this.action = action;
        this.reason = reason;
        this.changedAt = changedAt;
    }
}
