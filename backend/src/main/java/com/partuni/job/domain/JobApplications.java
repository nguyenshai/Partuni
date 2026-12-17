package com.partuni.job.domain;

import java.util.Collection;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * What the job feature needs to know about applications. Declared here and implemented by the
 * application feature, so job never reads another feature's table or depends on its classes.
 */
public interface JobApplications {

    /** The student's application to this job, if any (JobDetail.myApplicationId, A8). */
    Optional<UUID> findApplicationId(UUID studentId, UUID jobId);

    /** Applications per job; jobs without applications are absent. */
    Map<UUID, Long> countByJob(Collection<UUID> jobIds);
}
