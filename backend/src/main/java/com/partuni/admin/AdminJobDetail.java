package com.partuni.admin;

import com.partuni.job.domain.JobStatus;
import com.partuni.job.domain.Visibility;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** GET /admin/jobs/{id}: what the admin reviews, the {@code version} to send back, and the history. */
public record AdminJobDetail(UUID id, String title, String companyName, String city, String description,
                             String requirements, String schedule, String salary, JobStatus state,
                             Visibility visibility, Instant postedAt, Instant deadline, long version,
                             List<HistoryEntry> history) {

    public record HistoryEntry(JobModeration.Action action, String reason, String adminEmail, Instant changedAt) {
    }
}
