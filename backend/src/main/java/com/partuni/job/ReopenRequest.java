package com.partuni.job;

import jakarta.validation.constraints.NotNull;

import java.time.Instant;

public record ReopenRequest(@NotNull(message = "Deadline is required") Instant deadline) {
}
