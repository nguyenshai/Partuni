package com.partuni.common;

import java.util.regex.Pattern;

/** The company phone rule (UC11): a Vietnamese number, 0 + 9 digits or +84 + 9 digits. */
public final class Phones {

    /** Checked after {@link #normalize}, so separators are already removed. */
    public static final String REGEX = "^(0|\\+84)[0-9]{9}$";

    public static final String MESSAGE = "Phone must be 0 followed by 9 digits, or +84 followed by 9 digits.";

    private static final Pattern PATTERN = Pattern.compile(REGEX);
    private static final Pattern SEPARATORS = Pattern.compile("[\\s.()\\-]");

    private Phones() {
    }

    /** Removes spaces, dots, dashes and parentheses; blank or null becomes null. */
    public static String normalize(String phone) {
        if (phone == null || phone.isBlank()) {
            return null;
        }
        return SEPARATORS.matcher(phone).replaceAll("");
    }

    public static boolean isValid(String phone) {
        String normalized = normalize(phone);
        return normalized != null && PATTERN.matcher(normalized).matches();
    }
}
