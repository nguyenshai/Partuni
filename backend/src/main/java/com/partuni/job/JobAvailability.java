package com.partuni.job;

/** Whether students can still apply to a job (api.md v1.2). UNAVAILABLE = hidden or owner suspended. */
public enum JobAvailability {
    OPEN, CLOSED, EXPIRED, UNAVAILABLE
}
