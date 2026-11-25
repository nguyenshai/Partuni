package com.partuni.company;

import com.partuni.common.Emails;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CompanyRequest(
        @NotBlank(message = "Company name is required") @Size(max = 200) String name,
        @NotBlank(message = "Description is required") String description,
        @NotBlank(message = "City is required") @Size(max = 100) String city,
        @NotBlank(message = "Contact email is required")
        @Pattern(regexp = Emails.REGEX, message = "Invalid email")
        @Size(max = 254) String contactEmail,
        @Size(max = 2048) String website,
        @Size(max = 30) String phone,
        @Size(max = 100) String industry) {

    public CompanyRequest {
        name = trim(name);
        description = trim(description);
        city = trim(city);
        contactEmail = contactEmail == null ? null : contactEmail.trim();
        website = blankToNull(website);
        phone = blankToNull(phone);
        industry = blankToNull(industry);
    }

    private static String trim(String s) {
        return s == null ? null : s.trim();
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
