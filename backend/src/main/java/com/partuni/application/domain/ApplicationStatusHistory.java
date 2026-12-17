package com.partuni.application.domain;

import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

/** One status event: who changed what, and when. The first event (null → PENDING) is the submission. */
@Entity
@Table(name = "application_status_history")
public class ApplicationStatusHistory {

    @Id
    @Column(name = "history_id")
    private UUID id;

    @Column(name = "application_id", nullable = false)
    private UUID applicationId;

    @Column(name = "actor_account_id", nullable = false)
    private UUID actorAccountId;

    @Enumerated(EnumType.STRING)
    @Column(name = "status_from", length = 20)
    private ApplicationStatus statusFrom;

    @Enumerated(EnumType.STRING)
    @Column(name = "status_to", nullable = false, length = 20)
    private ApplicationStatus statusTo;

    @Column(columnDefinition = "text")
    private String message;

    @Column(name = "changed_at", nullable = false)
    private Instant changedAt;

    protected ApplicationStatusHistory() {
    }

    public ApplicationStatusHistory(UUID applicationId, UUID actorAccountId, ApplicationStatus statusFrom,
                                    ApplicationStatus statusTo, String message, Instant changedAt) {
        this.id = UUID.randomUUID();
        this.applicationId = applicationId;
        this.actorAccountId = actorAccountId;
        this.statusFrom = statusFrom;
        this.statusTo = statusTo;
        this.message = message;
        this.changedAt = changedAt;
    }

    public UUID getApplicationId() {
        return applicationId;
    }

    public ApplicationStatus getStatusTo() {
        return statusTo;
    }

    public String getMessage() {
        return message;
    }

    public Instant getChangedAt() {
        return changedAt;
    }
}
