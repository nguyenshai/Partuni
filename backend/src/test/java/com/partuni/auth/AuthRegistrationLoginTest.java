package com.partuni.auth;

import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.ConflictException;
import com.partuni.common.error.ForbiddenException;
import com.partuni.common.error.UnauthorizedException;
import com.partuni.profile.StudentProfile;
import com.partuni.profile.StudentProfileRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Unit tests for registering (UC01) and signing in (UC02) with a fast fake password encoder. */
class AuthRegistrationLoginTest {
    private static final Instant NOW = Instant.parse("2026-12-22T00:00:00Z");
    private static final Clock CLOCK = Clock.fixed(NOW, ZoneOffset.UTC);

    /** "h:" plus the password: enough to tell right from wrong without paying for BCrypt. */
    private static final PasswordEncoder ENCODER = new PasswordEncoder() {
        @Override
        public String encode(CharSequence raw) {
            return "h:" + raw;
        }

        @Override
        public boolean matches(CharSequence raw, String encoded) {
            return encoded.equals("h:" + raw);
        }
    };

    private final AccountRepository accounts = mock(AccountRepository.class);
    private final StudentProfileRepository profiles = mock(StudentProfileRepository.class);
    private final JwtService jwt = new JwtService("unit-test-secret-unit-test-secret-unit-test", Duration.ofHours(1), CLOCK);
    private final AuthService service = new AuthService(accounts, profiles, ENCODER, jwt, CLOCK);

    @Test
    void aStudentGetsAnAccountAndAProfileFromTheirNameAndEmail() {
        service.register(new RegisterRequest("  An Nguyen ", "An@Partuni.Test", "Password!2026", Role.STUDENT));

        ArgumentCaptor<Account> saved = ArgumentCaptor.forClass(Account.class);
        verify(accounts).saveAndFlush(saved.capture());
        assertThat(saved.getValue().getEmail()).isEqualTo("an@partuni.test");
        assertThat(saved.getValue().getPasswordHash()).isEqualTo("h:Password!2026");
        ArgumentCaptor<StudentProfile> profile = ArgumentCaptor.forClass(StudentProfile.class);
        verify(profiles).save(profile.capture());
        assertThat(profile.getValue().getFullName()).isEqualTo("An Nguyen");
    }

    @Test
    void aRecruiterGetsNoStudentProfile() {
        service.register(new RegisterRequest("Hiring Manager", "hr@partuni.test", "Password!2026", Role.RECRUITER));
        verify(accounts).saveAndFlush(any(Account.class));
        verify(profiles, never()).save(any());
    }

    @Test
    void administratorsCannotBeRegisteredAndPasswordsOver72BytesAreRefused() {
        assertThatThrownBy(() -> service.register(
                new RegisterRequest("Root", "root@partuni.test", "Password!2026", Role.ADMINISTRATOR)))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.register(
                new RegisterRequest("Long", "long@partuni.test", "p".repeat(73), Role.STUDENT)))
                .isInstanceOf(BadRequestException.class);
        verify(accounts, never()).saveAndFlush(any());
    }

    @Test
    void aDuplicateEmailIsAConflictWhetherSeenBeforeOrDuringTheSave() {
        when(accounts.existsByEmail("dup@partuni.test")).thenReturn(true);
        assertThatThrownBy(() -> service.register(
                new RegisterRequest("Dup", "dup@partuni.test", "Password!2026", Role.STUDENT)))
                .isInstanceOf(ConflictException.class);

        when(accounts.saveAndFlush(any())).thenThrow(new DataIntegrityViolationException("unique"));
        assertThatThrownBy(() -> service.register(
                new RegisterRequest("Race", "race@partuni.test", "Password!2026", Role.STUDENT)))
                .isInstanceOf(ConflictException.class);
        verify(profiles, never()).save(any());
    }

    @Test
    void loginReturnsATokenWithTheRoleAndTheAccountId() {
        Account account = Account.register("an@partuni.test", ENCODER.encode("Password!2026"), Role.STUDENT, NOW);
        when(accounts.findByEmail("an@partuni.test")).thenReturn(Optional.of(account));

        LoginResponse response = service.login(new LoginRequest("An@Partuni.test", "Password!2026"));

        assertThat(response.role()).isEqualTo(Role.STUDENT);
        assertThat(response.userId()).isEqualTo(account.getId());
        assertThat(jwt.parse(response.token())).isPresent();
    }

    @Test
    void aWrongOrOverlongPasswordLooksLikeAnUnknownAccount() {
        Account account = Account.register("an@partuni.test", ENCODER.encode("Password!2026"), Role.STUDENT, NOW);
        when(accounts.findByEmail("an@partuni.test")).thenReturn(Optional.of(account));

        assertThatThrownBy(() -> service.login(new LoginRequest("an@partuni.test", "wrong")))
                .isInstanceOf(UnauthorizedException.class);
        assertThatThrownBy(() -> service.login(new LoginRequest("an@partuni.test", "p".repeat(73))))
                .isInstanceOf(UnauthorizedException.class);
    }

    @Test
    void aSuspendedAccountIsForbiddenOnlyAfterTheRightPassword() {
        Account account = Account.register("an@partuni.test", ENCODER.encode("Password!2026"), Role.STUDENT, NOW);
        account.suspend();
        when(accounts.findByEmail("an@partuni.test")).thenReturn(Optional.of(account));

        assertThatThrownBy(() -> service.login(new LoginRequest("an@partuni.test", "wrong")))
                .isInstanceOf(UnauthorizedException.class);
        assertThatThrownBy(() -> service.login(new LoginRequest("an@partuni.test", "Password!2026")))
                .isInstanceOf(ForbiddenException.class);
    }
}
