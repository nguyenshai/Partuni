package com.partuni.admin;

import com.partuni.auth.AccountState;
import com.partuni.auth.Role;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** UserSummary + the state history, newest first. No password hash and no CV content. */
public record UserDetail(UUID accountId, String email, Role role, AccountState state, String displayName,
                         Instant createdAt, List<StateChangeEntry> stateHistory) {

    public record StateChangeEntry(AccountState fromState, AccountState toState, String reason, String adminEmail,
                                   Instant changedAt) {
    }
}
