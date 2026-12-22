package com.partuni.job.domain;

import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

/**
 * Body of POST and PUT /recruiter/jobs. Every field is optional here because a draft may be
 * incomplete (UC12 A1); the publish rules (A12) are checked by {@link JobPosting#validateForPublish}.
 */
public record JobInput(
        @Size(max = 200, message = "Title is too long") String title,
        String description,
        String requirements,
        @Size(max = 30, message = "Too many skills") List<@Size(max = 100, message = "Skill is too long") String> skills,
        @Size(max = 100, message = "City is too long") String city,
        EmploymentType employmentType,
        WorkArrangement workArrangement,
        @Size(max = 500, message = "Schedule is too long") String schedule,
        Instant deadline,
        @PositiveOrZero(message = "Salary must be 0 or more") Long salaryMin,
        @PositiveOrZero(message = "Salary must be 0 or more") Long salaryMax,
        PayPeriod payPeriod,
        @Size(max = 21, message = "Too many working slots") List<String> slots) {
}
