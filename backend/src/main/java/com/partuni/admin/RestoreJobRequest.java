package com.partuni.admin;

/** Body of POST /admin/jobs/{id}/restore. */
public record RestoreJobRequest(String reason, Long version) {
}
