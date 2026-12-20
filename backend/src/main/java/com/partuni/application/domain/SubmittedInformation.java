package com.partuni.application.domain;

import jakarta.persistence.*;
import org.hibernate.annotations.ColumnTransformer;

import java.time.Instant;
import java.util.UUID;

/** Immutable snapshot of the profile, portfolio links and cover note at submission (D3). */
@Entity
@Table(name = "submitted_information")
public class SubmittedInformation {

    @Id
    @Column(name = "application_id")
    private UUID applicationId;

    @Column(name = "profile_snapshot", nullable = false, columnDefinition = "jsonb")
    @ColumnTransformer(write = "?::jsonb")
    private String profileSnapshot;

    @Column(name = "portfolio_snapshot", nullable = false, columnDefinition = "jsonb")
    @ColumnTransformer(write = "?::jsonb")
    private String portfolioSnapshot;

    @Column(name = "cover_note", length = 1000)
    private String coverNote;

    @Column(name = "captured_at", nullable = false)
    private Instant capturedAt;

    /** The CV's library name when it was sent; null only in rows written before this column existed. */
    @Column(name = "cv_display_name")
    private String cvDisplayName;

    protected SubmittedInformation() {
    }

    public SubmittedInformation(UUID applicationId, String profileSnapshotJson, String portfolioSnapshotJson,
                                String coverNote, Instant capturedAt, String cvDisplayName) {
        this.applicationId = applicationId;
        this.profileSnapshot = profileSnapshotJson;
        this.portfolioSnapshot = portfolioSnapshotJson;
        this.coverNote = coverNote;
        this.capturedAt = capturedAt;
        this.cvDisplayName = cvDisplayName;
    }

    public UUID getApplicationId() {
        return applicationId;
    }

    public String getProfileSnapshot() {
        return profileSnapshot;
    }

    public String getPortfolioSnapshot() {
        return portfolioSnapshot;
    }

    public String getCoverNote() {
        return coverNote;
    }

    public String getCvDisplayName() {
        return cvDisplayName;
    }

    public Instant getCapturedAt() {
        return capturedAt;
    }
}
