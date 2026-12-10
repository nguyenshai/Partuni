package com.partuni.admin;

import com.partuni.auth.Account;
import com.partuni.auth.AccountRepository;
import com.partuni.auth.AccountState;
import com.partuni.auth.Role;
import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.ConflictException;
import com.partuni.common.error.NotFoundException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/**
 * UC17 suspend and reactivate accounts. The state and its audit row are saved in one transaction.
 * Suspension takes effect at once: JwtAuthFilter reloads the account on every request (401), login
 * returns 403, and the recruiter's jobs stop being open because an open job needs an ACTIVE owner.
 */
@Service
public class AdminUserService {

    static final int REASON_MAX = 500;
    /** T2: the reason saved when the administrator gives none. */
    static final String DEFAULT_SUSPEND_REASON = "Violated app policy";
    static final String DEFAULT_REACTIVATE_REASON = "Reactivated by an administrator";

    private static final String SELECT = "select a.account_id, a.email, a.role, a.account_state, a.created_at, "
            + "coalesce(sp.full_name, c.name) as display_name from account a "
            + "left join student_profile sp on sp.student_account_id = a.account_id "
            + "left join company c on c.recruiter_account_id = a.account_id ";

    private static final RowMapper<UserSummary> SUMMARY = (rs, n) -> new UserSummary(
            rs.getObject("account_id", UUID.class), rs.getString("email"), Role.valueOf(rs.getString("role")),
            AccountState.valueOf(rs.getString("account_state")), rs.getString("display_name"),
            rs.getTimestamp("created_at").toInstant());

    private final AccountRepository accounts;
    private final AccountStateChangeRepository changes;
    private final JdbcTemplate jdbc;
    private final Clock clock;

    public AdminUserService(AccountRepository accounts, AccountStateChangeRepository changes, JdbcTemplate jdbc,
                            Clock clock) {
        this.accounts = accounts;
        this.changes = changes;
        this.jdbc = jdbc;
        this.clock = clock;
    }

    /** Newest first; query matches email or display name ignoring case. No paging (known limitation). */
    @Transactional(readOnly = true)
    public List<UserSummary> list(String query, Role role, AccountState state) {
        StringBuilder sql = new StringBuilder(SELECT).append("where 1 = 1 ");
        List<Object> args = new ArrayList<>();
        if (query != null && !query.isBlank()) {
            String like = "%" + query.trim().toLowerCase(Locale.ROOT)
                    .replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
            sql.append("and (lower(a.email) like ? or lower(coalesce(sp.full_name, c.name, '')) like ?) ");
            args.add(like);
            args.add(like);
        }
        if (role != null) {
            sql.append("and a.role = ? ");
            args.add(role.name());
        }
        if (state != null) {
            sql.append("and a.account_state = ? ");
            args.add(state.name());
        }
        sql.append("order by a.created_at desc, a.account_id");
        return jdbc.query(sql.toString(), SUMMARY, args.toArray());
    }

    @Transactional(readOnly = true)
    public UserDetail get(UUID accountId) {
        List<UserSummary> rows = jdbc.query(SELECT + "where a.account_id = ?", SUMMARY, accountId);
        if (rows.isEmpty()) {
            throw new NotFoundException("User not found");
        }
        UserSummary s = rows.get(0);
        List<UserDetail.StateChangeEntry> history = jdbc.query(
                "select ch.state_from, ch.state_to, ch.reason, ad.email as admin_email, ch.changed_at "
                        + "from account_state_change ch join account ad on ad.account_id = ch.admin_account_id "
                        + "where ch.account_id = ? order by ch.changed_at desc, ch.change_id",
                (rs, n) -> new UserDetail.StateChangeEntry(AccountState.valueOf(rs.getString("state_from")),
                        AccountState.valueOf(rs.getString("state_to")), rs.getString("reason"),
                        rs.getString("admin_email"), rs.getTimestamp("changed_at").toInstant()),
                accountId);
        return new UserDetail(s.accountId(), s.email(), s.role(), s.state(), s.displayName(), s.createdAt(), history);
    }

    /** Check order: 404 unknown, 400 own account or reason too long, 409 already suspended. */
    @Transactional
    public UserDetail suspend(UUID adminId, UUID accountId, String reason) {
        Account account = accounts.findById(accountId).orElseThrow(() -> new NotFoundException("User not found"));
        if (account.getId().equals(adminId)) {
            throw new BadRequestException("You cannot suspend your own account");
        }
        String why = reason(reason, DEFAULT_SUSPEND_REASON);
        if (account.getState() == AccountState.SUSPENDED) {
            throw new ConflictException("This account is already suspended");
        }
        account.suspend();
        accounts.saveAndFlush(account);
        changes.save(new AccountStateChange(accountId, adminId, AccountState.ACTIVE, AccountState.SUSPENDED, why,
                clock.instant()));
        changes.flush();
        return get(accountId);
    }

    /** Check order: 404 unknown, 400 reason too long, 409 already active. Nothing else is reopened (T3). */
    @Transactional
    public UserDetail reactivate(UUID adminId, UUID accountId, String reason) {
        Account account = accounts.findById(accountId).orElseThrow(() -> new NotFoundException("User not found"));
        String why = reason(reason, DEFAULT_REACTIVATE_REASON);
        if (account.getState() == AccountState.ACTIVE) {
            throw new ConflictException("This account is already active");
        }
        account.reactivate();
        accounts.saveAndFlush(account);
        changes.save(new AccountStateChange(accountId, adminId, AccountState.SUSPENDED, AccountState.ACTIVE, why,
                clock.instant()));
        changes.flush();
        return get(accountId);
    }

    private static String reason(String reason, String fallback) {
        String r = reason == null || reason.isBlank() ? fallback : reason.trim();
        if (r.length() > REASON_MAX) {
            throw new BadRequestException("The reason is longer than 500 characters",
                    Map.of("reason", "At most 500 characters"));
        }
        return r;
    }
}
