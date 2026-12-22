package com.partuni.admin;

import com.partuni.job.domain.JobModerations;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/** Tells the job feature why a job is hidden: the reason of its newest moderation row, if that is a hide. */
@Component
class JobModerationReasons implements JobModerations {

    private final JdbcTemplate jdbc;

    JobModerationReasons(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    @Transactional(readOnly = true)
    public Map<UUID, String> hideReasons(Collection<UUID> jobIds) {
        Map<UUID, String> reasons = new HashMap<>();
        if (jobIds.isEmpty()) {
            return reasons;
        }
        String marks = String.join(",", jobIds.stream().map(id -> "?").toList());
        jdbc.query("select distinct on (job_id) job_id, action, reason from job_moderation where job_id in (" + marks
                        + ") order by job_id, changed_at desc, moderation_id",
                rs -> {
                    if ("HIDE".equals(rs.getString("action"))) {
                        reasons.put(rs.getObject("job_id", UUID.class), rs.getString("reason"));
                    }
                }, jobIds.toArray());
        return reasons;
    }
}
