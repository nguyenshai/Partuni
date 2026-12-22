package com.partuni.job.domain;

import java.util.Collection;
import java.util.Map;
import java.util.UUID;

/**
 * What the job feature needs to know about moderation. Declared here and implemented by the admin
 * feature, so job never reads another feature's table (same pattern as {@link JobApplications}).
 */
public interface JobModerations {

    /** Why each of these jobs was hidden, from the newest hide. Jobs hidden without a record are absent. */
    Map<UUID, String> hideReasons(Collection<UUID> jobIds);
}
