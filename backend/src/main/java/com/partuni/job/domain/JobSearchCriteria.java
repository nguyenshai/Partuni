package com.partuni.job.domain;

import com.partuni.common.error.BadRequestException;

import java.util.Arrays;
import java.util.List;
import java.util.Map;

/**
 * Query parameters of GET /jobs (UC06, UC07). Blank values mean "no filter". {@code payPeriod} only matters
 * together with a salary bound, {@code slots} keeps only jobs the student can fully attend (see
 * {@link JobSpecifications}).
 */
public record JobSearchCriteria(String keyword, String city, Long salaryMin, Long salaryMax, PayPeriod payPeriod,
                                List<String> skills, List<WorkSlot> slots) {

    public static JobSearchCriteria of(String keyword, String city, Long salaryMin, Long salaryMax, String payPeriod,
                                       String skills, String slots) {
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
        PayPeriod period = parsePayPeriod(payPeriod);
        List<String> skillList = skills == null ? List.of() : Arrays.stream(skills.split(","))
                .map(String::trim).filter(s -> !s.isEmpty()).distinct().toList();
        return new JobSearchCriteria(blankToNull(keyword), blankToNull(city), salaryMin, salaryMax, period, skillList,
                WorkSlot.parseAll(slots == null ? null : Arrays.asList(slots.split(","))));
    }

    private static PayPeriod parsePayPeriod(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return PayPeriod.valueOf(value.trim().toUpperCase(java.util.Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Unknown pay period", Map.of("payPeriod", "Must be HOUR or MONTH"));
        }
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
