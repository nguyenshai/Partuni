package com.partuni.job.recruiter;

import com.partuni.job.domain.Visibility;
import com.partuni.job.domain.JobStatus;
import com.partuni.job.domain.JobPosting;
import java.time.Instant;
import java.util.UUID;

/**
 * A18: {@code expired} is computed; {@code applicationCount} counts applications of every status.
 * {@code moderationReason} is why an administrator hid the job, null while it is visible (UC18).
 */
public record RecruiterJobSummary(UUID id, String title, JobStatus state, Visibility visibility,
                                  Instant deadline, boolean expired, long applicationCount,
                                  String moderationReason) {

    static RecruiterJobSummary from(JobPosting job, Instant now, long applicationCount, String moderationReason) {
        return new RecruiterJobSummary(job.getId(), job.getTitle(), job.getStatus(), job.getVisibility(),
                job.getDeadline(), job.isExpired(now), applicationCount, moderationReason);
    }
}
