package com.partuni.job.domain;

import java.text.NumberFormat;
import java.util.Locale;

/**
 * The {@code salary} display string of the PA4 contract v1.1 (VND per month or per hour, vi-VN digit grouping),
 * or null when the job has no salary. The app may still format salaryMin/salaryMax itself.
 */
public final class SalaryText {

    private static final Locale VI_VN = Locale.forLanguageTag("vi-VN");
    private SalaryText() {
    }

    public static String format(Long min, Long max, PayPeriod period) {
        if (min == null && max == null) {
            return null;
        }
        String unit = period == PayPeriod.HOUR ? " VND/giờ" : " VND/tháng";
        if (min == null) {
            return "Đến " + amount(max) + unit;
        }
        if (max == null) {
            return "Từ " + amount(min) + unit;
        }
        if (min.equals(max)) {
            return amount(min) + unit;
        }
        return amount(min) + " - " + amount(max) + unit;
    }

    private static String amount(long value) {
        return NumberFormat.getIntegerInstance(VI_VN).format(value);
    }
}
