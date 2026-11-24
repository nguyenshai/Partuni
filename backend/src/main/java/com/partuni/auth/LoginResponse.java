package com.partuni.auth;

import java.util.UUID;

public record LoginResponse(String token, Role role, UUID userId) {
}
