package com.partuni.auth;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface AccountRepository extends JpaRepository<Account, UUID> {

    /** Emails are stored trimmed and lowercase, so callers pass a normalized email. */
    Optional<Account> findByEmail(String email);

    boolean existsByEmail(String email);
}
