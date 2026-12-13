package com.partuni.admin;

import com.partuni.auth.Account;
import com.partuni.auth.AccountRepository;
import com.partuni.auth.AccountState;
import com.partuni.auth.Role;
import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.ConflictException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class AdminAgentTest {
    private final UUID admin = UUID.randomUUID();
    private final Account target = Account.register("candidate@partuni.test", "hash", Role.STUDENT, Instant.EPOCH);
    private final AccountRepository accounts = mock(AccountRepository.class);
    private final AccountStateChangeRepository history = mock(AccountStateChangeRepository.class);
    private final JdbcTemplate jdbc = mock(JdbcTemplate.class);
    private final AdminUserService service = new AdminUserService(accounts, history, jdbc, Clock.systemUTC());

    @ParameterizedTest
    @ValueSource(ints = {0, 499, 500})
    void generateAcceptedReasonBoundaryCases(int length) {
        when(accounts.findById(target.getId())).thenReturn(Optional.of(target));
        when(jdbc.query(startsWith("select a.account_id"), any(RowMapper.class), eq(target.getId())))
                .thenReturn(List.of(new UserSummary(target.getId(), target.getEmail(), Role.STUDENT,
                        AccountState.SUSPENDED, "Candidate", Instant.EPOCH)));
        assertThat(service.suspend(admin, target.getId(), "x".repeat(length)).state()).isEqualTo(AccountState.SUSPENDED);
        assertThat(target.isActive()).isFalse();
        verify(history).save(any(AccountStateChange.class));
        verify(history).flush();
    }

    @Test
    void reasonOneCharacterOverLimitLeavesStateUnchanged() {
        when(accounts.findById(target.getId())).thenReturn(Optional.of(target));
        assertThatThrownBy(() -> service.suspend(admin, target.getId(), "x".repeat(501)))
                .isInstanceOf(BadRequestException.class);
        assertThat(target.isActive()).isTrue();
        verifyNoInteractions(history);
    }

    @Test
    void alreadyActiveAccountCannotBeReactivated() {
        when(accounts.findById(target.getId())).thenReturn(Optional.of(target));
        assertThatThrownBy(() -> service.reactivate(admin, target.getId(), null))
                .isInstanceOf(ConflictException.class);
        verifyNoInteractions(history);
    }
}
