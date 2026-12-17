package com.partuni.job.domain;

import java.text.NumberFormat;
import java.util.Locale;

/**
 * The {@code salary} display string of the PA4 contract v1.1 (VND per month, vi-VN digit grouping),
 * or null when the job has no salary. The app may still format salaryMin/salaryMax itself.
 */
public final class SalaryText {

    private static final Locale VI_VN = Locale.forLanguageTag("vi-VN");
    private static final String UNIT = " VND/tháng";

    private SalaryText() {
    }

    public static String format(Long min, Long max) {
        if (min == null && max == null) {
            return null;
        }
        if (min == null) {
            return "Đến " + amount(max) + UNIT;
        }
        if (max == null) {
            return "Từ " + amount(min) + UNIT;
        }
        if (min.equals(max)) {
            return amount(min) + UNIT;
        }
        return amount(min) + " - " + amount(max) + UNIT;
    }

    private static String amount(long value) {
        return NumberFormat.getIntegerInstance(VI_VN).format(value);
    }
}
