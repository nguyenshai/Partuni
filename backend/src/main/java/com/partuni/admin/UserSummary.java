package com.partuni.admin;

import com.partuni.auth.AccountState;
import com.partuni.auth.Role;

import java.time.Instant;
import java.util.UUID;

/** One row of GET /admin/users. displayName = student full name or company name, or null. */
public record UserSummary(UUID accountId, String email, Role role, AccountState state, String displayName,
                          Instant createdAt) {
}
