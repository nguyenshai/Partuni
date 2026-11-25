package com.partuni.job;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** List item of GET /jobs (api.md JobSummary). */
public record JobSummary(UUID id, String title, String companyName, String city,
                         EmploymentType employmentType, WorkArrangement workArrangement,
                         String salary, Long salaryMin, Long salaryMax, Instant deadline, Instant postedAt,
                         List<String> skills) {

    static JobSummary from(JobPosting job) {
        return new JobSummary(job.getId(), job.getTitle(), job.getCompany().getName(), job.getCity(),
                job.getEmploymentType(), job.getWorkArrangement(),
                SalaryText.format(job.getSalaryMin(), job.getSalaryMax()), job.getSalaryMin(), job.getSalaryMax(),
                job.getDeadline(), job.getPublishedAt(), List.copyOf(job.getSkills()));
    }
}
