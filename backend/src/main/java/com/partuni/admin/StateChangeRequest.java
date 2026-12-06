package com.partuni.admin;

/** Body of suspend and reactivate; the reason is optional. */
public record StateChangeRequest(String reason) {
}
