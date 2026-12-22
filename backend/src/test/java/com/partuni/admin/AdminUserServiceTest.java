package com.partuni.admin;

import com.partuni.auth.Account;
import com.partuni.auth.AccountRepository;
import com.partuni.auth.AccountState;
import com.partuni.auth.Role;
import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.ConflictException;
import com.partuni.common.error.NotFoundException;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Unit tests for suspending and reactivating accounts (UC17); the database access is mocked. */
class AdminUserServiceTest {
    private static final Instant NOW = Instant.parse("2026-12-22T00:00:00Z");

    private final AccountRepository accounts = mock(AccountRepository.class);
    private final AccountStateChangeRepository changes = mock(AccountStateChangeRepository.class);
    private final List<String> sqls = new ArrayList<>();
    private final List<Object[]> argLists = new ArrayList<>();
    private boolean userExists = true;
    private final JdbcTemplate jdbc = mock(JdbcTemplate.class, call -> {
        if (!call.getMethod().getName().equals("query")) {
            return null;
        }
        String sql = call.getArgument(0);
        sqls.add(sql);
        Object[] args = call.getArguments();
        argLists.add(java.util.Arrays.copyOfRange(args, 2, args.length));
        if (sql.contains("where a.account_id = ?") && userExists) {
            return List.of(new UserSummary(UUID.randomUUID(), "user@partuni.test", Role.STUDENT,
                    AccountState.ACTIVE, "User", NOW));
        }
        return List.of();
    });
    private final AdminUserService service = new AdminUserService(accounts, changes, jdbc,
            Clock.fixed(NOW, ZoneOffset.UTC));

    private final UUID adminId = UUID.randomUUID();
    private final Account user = Account.register("user@partuni.test", "hash", Role.STUDENT, NOW);

    private void userIsKnown() {
        when(accounts.findById(user.getId())).thenReturn(Optional.of(user));
    }

    @Test
    void listBuildsOneConditionPerFilterAndEscapesWildcards() {
        service.list(" 100%_A ", Role.RECRUITER, AccountState.SUSPENDED);

        assertThat(sqls.get(0)).contains("a.role = ?").contains("a.account_state = ?");
        assertThat(argLists.get(0)).containsExactly("%100\\%\\_a%", "%100\\%\\_a%", "RECRUITER", "SUSPENDED");
    }

    @Test
    void listWithoutFiltersHasNoConditions() {
        service.list(null, null, null);
        assertThat(sqls.get(0)).doesNotContain("a.role = ?").doesNotContain("like ?");
    }

    @Test
    void getFailsForAnUnknownUser() {
        userExists = false;
        assertThatThrownBy(() -> service.get(UUID.randomUUID())).isInstanceOf(NotFoundException.class);
    }

    @Test
    void suspendChangesTheStateAndWritesAnAuditRowWithTheDefaultReason() {
        userIsKnown();

        UserDetail detail = service.suspend(adminId, user.getId(), null);

        assertThat(user.getState()).isEqualTo(AccountState.SUSPENDED);
        assertThat(detail.email()).isEqualTo("user@partuni.test");
        verify(accounts).saveAndFlush(user);
        verify(changes).save(any(AccountStateChange.class));
        verify(changes).flush();
    }

    @Test
    void suspendRefusesYourOwnAccountAnUnknownUserALongReasonAndASuspendedUser() {
        assertThatThrownBy(() -> service.suspend(adminId, UUID.randomUUID(), "x")).isInstanceOf(NotFoundException.class);

        when(accounts.findById(adminId)).thenReturn(Optional.of(Account.register("a@partuni.test", "h",
                Role.ADMINISTRATOR, NOW)));
        Account self = Account.register("self@partuni.test", "h", Role.ADMINISTRATOR, NOW);
        when(accounts.findById(self.getId())).thenReturn(Optional.of(self));
        assertThatThrownBy(() -> service.suspend(self.getId(), self.getId(), null))
                .isInstanceOf(BadRequestException.class);

        userIsKnown();
        assertThatThrownBy(() -> service.suspend(adminId, user.getId(), "r".repeat(501)))
                .isInstanceOf(BadRequestException.class);
        user.suspend();
        assertThatThrownBy(() -> service.suspend(adminId, user.getId(), "again"))
                .isInstanceOf(ConflictException.class);
        verify(changes, never()).save(any());
    }

    @Test
    void reactivateOpensASuspendedAccountButNotAnActiveOne() {
        userIsKnown();
        assertThatThrownBy(() -> service.reactivate(adminId, user.getId(), "fine"))
                .isInstanceOf(ConflictException.class);

        user.suspend();
        service.reactivate(adminId, user.getId(), " Appeal accepted ");

        assertThat(user.getState()).isEqualTo(AccountState.ACTIVE);
        verify(changes).save(any(AccountStateChange.class));
    }

    @Test
    void reactivateChecksTheUserAndTheReasonLength() {
        assertThatThrownBy(() -> service.reactivate(adminId, UUID.randomUUID(), null))
                .isInstanceOf(NotFoundException.class);
        userIsKnown();
        user.suspend();
        assertThatThrownBy(() -> service.reactivate(adminId, user.getId(), "r".repeat(501)))
                .isInstanceOf(BadRequestException.class);
    }
}
