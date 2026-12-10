package com.partuni.admin;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface AccountStateChangeRepository extends JpaRepository<AccountStateChange, UUID> {
}
