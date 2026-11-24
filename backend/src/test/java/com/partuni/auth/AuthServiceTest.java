package com.partuni.auth;

import com.partuni.common.error.UnauthorizedException;
import com.partuni.profile.StudentProfileRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Clock;
import java.time.Duration;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class AuthServiceTest {

    /** Counts hash comparisons so the test can see whether the slow BCrypt path ran. */
    static class CountingEncoder implements PasswordEncoder {
        final PasswordEncoder bcrypt = new BCryptPasswordEncoder();
        final AtomicInteger matches = new AtomicInteger();

        @Override
        public String encode(CharSequence raw) {
            return bcrypt.encode(raw);
        }

        @Override
        public boolean matches(CharSequence raw, String encoded) {
            matches.incrementAndGet();
            return bcrypt.matches(raw, encoded);
        }
    }

    @Test
    void unknownEmailStillRunsAPasswordCheck() {
        AccountRepository accounts = mock(AccountRepository.class);
        when(accounts.findByEmail(anyString())).thenReturn(Optional.empty());
        CountingEncoder encoder = new CountingEncoder();
        Clock clock = Clock.systemUTC();
        AuthService service = new AuthService(accounts, mock(StudentProfileRepository.class), encoder,
                new JwtService("unit-test-secret-unit-test-secret-unit-test-secret-42", Duration.ofHours(24), clock), clock);

        assertThatThrownBy(() -> service.login(new LoginRequest("ghost@pu.test", "Valid@123")))
                .isInstanceOf(UnauthorizedException.class);
        assertThat(encoder.matches.get()).isEqualTo(1);
    }
}
