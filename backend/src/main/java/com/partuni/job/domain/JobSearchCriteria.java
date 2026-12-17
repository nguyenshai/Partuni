package com.partuni.job.domain;

import com.partuni.common.error.BadRequestException;

import java.util.Arrays;
import java.util.List;
import java.util.Map;

/** Query parameters of GET /jobs (UC06, UC07). Blank values mean "no filter". */
public record JobSearchCriteria(String keyword, String city, Long salaryMin, Long salaryMax, List<String> skills) {

    public static JobSearchCriteria of(String keyword, String city, Long salaryMin, Long salaryMax, String skills) {
        if (salaryMin != null && salaryMin < 0) {
            throw new BadRequestException("Salary filters must be 0 or more", Map.of("salaryMin", "Must be 0 or more"));
        }
        if (salaryMax != null && salaryMax < 0) {
            throw new BadRequestException("Salary filters must be 0 or more", Map.of("salaryMax", "Must be 0 or more"));
        }
        if (salaryMin != null && salaryMax != null && salaryMin > salaryMax) {
            throw new BadRequestException("Minimum salary must not exceed maximum salary",
                    Map.of("salaryMin", "Must not exceed salaryMax"));
        }
        List<String> skillList = skills == null ? List.of() : Arrays.stream(skills.split(","))
                .map(String::trim).filter(s -> !s.isEmpty()).distinct().toList();
        return new JobSearchCriteria(blankToNull(keyword), blankToNull(city), salaryMin, salaryMax, skillList);
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
