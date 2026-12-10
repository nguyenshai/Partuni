package com.partuni.auth;

import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "account")
public class Account {

    @Id
    @Column(name = "account_id")
    private UUID id;

    @Column(nullable = false, unique = true, length = 254)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Role role;

    @Enumerated(EnumType.STRING)
    @Column(name = "account_state", nullable = false, length = 20)
    private AccountState state;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected Account() {
    }

    public static Account register(String email, String passwordHash, Role role, Instant now) {
        Account a = new Account();
        a.id = UUID.randomUUID();
        a.email = email;
        a.passwordHash = passwordHash;
        a.role = role;
        a.state = AccountState.ACTIVE;
        a.createdAt = now;
        return a;
    }

    public boolean isActive() {
        return state == AccountState.ACTIVE;
    }

    public void suspend() {
        state = AccountState.SUSPENDED;
    }

    /** UC17: reactivation reopens nothing else (T3). */
    public void reactivate() {
        state = AccountState.ACTIVE;
    }

    public UUID getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public Role getRole() {
        return role;
    }

    public AccountState getState() {
        return state;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
