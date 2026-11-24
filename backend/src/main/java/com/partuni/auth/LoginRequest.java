package com.partuni.auth;

import com.partuni.common.Emails;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/** A7: a missing or malformed email or password is 400. */
public record LoginRequest(
        @NotBlank(message = "Email is required")
        @Pattern(regexp = Emails.REGEX, message = "Invalid email")
        String email,

        @NotBlank(message = "Password is required")
        String password) {

    public LoginRequest {
        email = Emails.normalize(email);
    }
}
