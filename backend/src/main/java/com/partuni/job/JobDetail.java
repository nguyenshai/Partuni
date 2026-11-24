package com.partuni.job;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** JobSummary fields plus the detail fields (api.md JobDetail, A8). */
public record JobDetail(
        UUID id,
        String title,
        String companyName,
        String city,
        EmploymentType employmentType,
        WorkArrangement workArrangement,
        Long salaryMin,
        Long salaryMax,
        Instant deadline,
        Instant postedAt,
        List<String> skills,
        String description,
        String requirements,
        String schedule,
        JobStatus state,
        Visibility visibility,
        boolean acceptingApplications,
        UUID myApplicationId) {

    public static JobDetail from(JobPosting job, Instant now, boolean ownerActive, UUID myApplicationId) {
        return new JobDetail(job.getId(), job.getTitle(), job.getCompany().getName(), job.getCity(),
                job.getEmploymentType(), job.getWorkArrangement(), job.getSalaryMin(), job.getSalaryMax(),
                job.getDeadline(), job.getPublishedAt(), List.copyOf(job.getSkills()), job.getDescription(),
                job.getRequirements(), job.getSchedule(), job.getStatus(), job.getVisibility(),
                job.acceptsApplications(now, ownerActive), myApplicationId);
    }
}
