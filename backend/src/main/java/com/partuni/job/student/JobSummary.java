package com.partuni.job.student;

import com.partuni.job.domain.PayPeriod;
import com.partuni.job.domain.SalaryText;
import com.partuni.job.domain.WorkArrangement;
import com.partuni.job.domain.EmploymentType;
import com.partuni.job.domain.JobPosting;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** List item of GET /jobs (api.md JobSummary). */
public record JobSummary(UUID id, String title, String companyName, String city,
                         EmploymentType employmentType, WorkArrangement workArrangement,
                         String salary, Long salaryMin, Long salaryMax, PayPeriod payPeriod,
                         Instant deadline, Instant postedAt, List<String> skills,
                         boolean companyVerified) {

    static JobSummary from(JobPosting job) {
        return new JobSummary(job.getId(), job.getTitle(), job.getCompany().getName(), job.getCity(),
                job.getEmploymentType(), job.getWorkArrangement(),
                SalaryText.format(job.getSalaryMin(), job.getSalaryMax(), job.getPayPeriod()), job.getSalaryMin(),
                job.getSalaryMax(), job.getPayPeriod(), job.getDeadline(), job.getPublishedAt(), List.copyOf(job.getSkills()),
                job.getCompany().isVerified());
    }
}
