package com.partuni.job.domain;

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
        String salary,
        Long salaryMin,
        Long salaryMax,
        PayPeriod payPeriod,
        Instant deadline,
        Instant postedAt,
        List<String> skills,
        String companyIndustry,
        String description,
        String requirements,
        String schedule,
        List<String> slots,
        JobStatus state,
        Visibility visibility,
        boolean acceptingApplications,
        UUID myApplicationId,
        boolean companyVerified) {

    public static JobDetail from(JobPosting job, Instant now, boolean ownerActive, UUID myApplicationId) {
        return new JobDetail(job.getId(), job.getTitle(), job.getCompany().getName(), job.getCity(),
                job.getEmploymentType(), job.getWorkArrangement(),
                SalaryText.format(job.getSalaryMin(), job.getSalaryMax(), job.getPayPeriod()), job.getSalaryMin(),
                job.getSalaryMax(), job.getPayPeriod(), job.getDeadline(), job.getPublishedAt(), List.copyOf(job.getSkills()),
                job.getCompany().getIndustry(), job.getDescription(),
                job.getRequirements(), job.getSchedule(), job.getSlots(), job.getStatus(), job.getVisibility(),
                job.acceptsApplications(now, ownerActive), myApplicationId, job.getCompany().isVerified());
    }
}
