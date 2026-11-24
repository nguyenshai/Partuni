package com.partuni.common;

import java.util.Locale;
import java.util.regex.Pattern;

/** One definition of a "valid email" for registration, login, company and profile checks. */
public final class Emails {

    /** local@domain.tld: no spaces, exactly one @, and a dot in the domain. */
    public static final String REGEX = "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$";

    private static final Pattern PATTERN = Pattern.compile(REGEX);

    private Emails() {
    }

    public static boolean isValid(String email) {
        return email != null && email.length() <= 254 && PATTERN.matcher(email).matches();
    }

    public static String normalize(String email) {
        return email == null ? null : email.trim().toLowerCase(Locale.ROOT);
    }
}
