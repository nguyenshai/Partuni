package com.partuni.common.security;

import com.partuni.auth.Role;

import java.util.UUID;

/** The authenticated caller, injected with {@code @AuthenticationPrincipal CurrentUser}. */
public record CurrentUser(UUID accountId, Role role) {
}
