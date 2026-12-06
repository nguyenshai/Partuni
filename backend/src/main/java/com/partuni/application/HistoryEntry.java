package com.partuni.application;

import java.time.Instant;

/** One status change shown to students and recruiters (point P-c). The actor is never shown. */
public record HistoryEntry(ApplicationStatus status, Instant changedAt, String message) {
}
