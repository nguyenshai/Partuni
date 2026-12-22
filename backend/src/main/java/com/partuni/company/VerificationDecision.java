package com.partuni.company;

/** Body of POST /admin/verifications/{id}/decision. {@code version} is the one the admin read (409 if stale). */
public record VerificationDecision(Decision decision, String note, Long version) {

    public enum Decision { VERIFIED, REJECTED }
}
