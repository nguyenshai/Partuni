package com.partuni.auth;

import com.partuni.common.Emails;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank(message = "Full name is required")
        @Size(max = 200, message = "Full name is too long")
        String fullName,

        @NotBlank(message = "Email is required")
        @Pattern(regexp = Emails.REGEX, message = "Invalid email")
        @Size(max = 254, message = "Email is too long")
        String email,

        @NotBlank(message = "Password is required")
        @Size(min = 8, max = 72, message = "Password must be 8 to 72 characters")
        String password,

        @NotNull(message = "Role is required")
        Role role) {

    public RegisterRequest {
        email = Emails.normalize(email);
        fullName = fullName == null ? null : fullName.trim();
    }
}
