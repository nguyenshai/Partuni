package com.partuni.admin;

import com.partuni.auth.AccountState;
import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

/** Audit row for one suspend or reactivate (UC17, BR11, BR12). Never changed once written. */
@Entity
@Table(name = "account_state_change")
public class AccountStateChange {

    @Id
    @Column(name = "change_id")
    private UUID id;

    @Column(name = "account_id", nullable = false)
    private UUID accountId;

    @Column(name = "admin_account_id", nullable = false)
    private UUID adminAccountId;

    @Enumerated(EnumType.STRING)
    @Column(name = "state_from", nullable = false, length = 20)
    private AccountState stateFrom;

    @Enumerated(EnumType.STRING)
    @Column(name = "state_to", nullable = false, length = 20)
    private AccountState stateTo;

    @Column(nullable = false, columnDefinition = "text")
    private String reason;

    @Column(name = "changed_at", nullable = false)
    private Instant changedAt;

    protected AccountStateChange() {
    }

    public AccountStateChange(UUID accountId, UUID adminAccountId, AccountState stateFrom, AccountState stateTo,
                              String reason, Instant changedAt) {
        this.id = UUID.randomUUID();
        this.accountId = accountId;
        this.adminAccountId = adminAccountId;
        this.stateFrom = stateFrom;
        this.stateTo = stateTo;
        this.reason = reason;
        this.changedAt = changedAt;
    }
}
