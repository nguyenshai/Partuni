package com.partuni.admin;

import com.partuni.job.domain.JobStatus;
import com.partuni.job.domain.Visibility;

import java.time.Instant;
import java.util.UUID;

/** One row of GET /admin/jobs. */
public record AdminJobSummary(UUID id, String title, String companyName, String city, JobStatus state,
                              Visibility visibility, Instant postedAt, Instant deadline) {
}
