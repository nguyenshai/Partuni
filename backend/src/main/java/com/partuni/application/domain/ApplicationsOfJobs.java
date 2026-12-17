package com.partuni.application.domain;

import com.partuni.job.domain.JobApplications;
import org.springframework.stereotype.Component;

import java.util.Collection;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

/** Answers the job feature's questions about applications. */
@Component
class ApplicationsOfJobs implements JobApplications {

    private final ApplicationRepository applications;

    ApplicationsOfJobs(ApplicationRepository applications) {
        this.applications = applications;
    }

    @Override
    public Optional<UUID> findApplicationId(UUID studentId, UUID jobId) {
        return applications.findByStudentAccountIdAndJobId(studentId, jobId).map(Application::getId);
    }

    @Override
    public Map<UUID, Long> countByJob(Collection<UUID> jobIds) {
        if (jobIds.isEmpty()) {
            return Map.of();
        }
        return applications.countByJobIds(jobIds).stream()
                .collect(Collectors.toMap(row -> (UUID) row[0], row -> (Long) row[1]));
    }
}
