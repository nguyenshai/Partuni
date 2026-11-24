package com.partuni.auth;

import com.partuni.common.security.CurrentUser;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

class JwtServiceTest {

    private static final String SECRET = "unit-test-secret-unit-test-secret-unit-test-secret-42";
    private static final Instant NOW = Instant.parse("2026-11-24T10:00:00Z");

    private final Account student = Account.register("an@pu.test", "hash", Role.STUDENT, NOW);

    private JwtService at(Instant instant) {
        return new JwtService(SECRET, Duration.ofHours(24), Clock.fixed(instant, ZoneOffset.UTC));
    }

    @Test
    void issuedTokenParsesToAccountIdAndRole() {
        String token = at(NOW).issue(student);

        Optional<CurrentUser> user = at(NOW.plusSeconds(60)).parse(token);

        assertThat(user).contains(new CurrentUser(student.getId(), Role.STUDENT));
    }

    @Test
    void tokenExpiresAfter24Hours() {
        String token = at(NOW).issue(student);

        assertThat(at(NOW.plus(Duration.ofHours(23))).parse(token)).isPresent();
        assertThat(at(NOW.plus(Duration.ofHours(24)).plusSeconds(1)).parse(token)).isEmpty();
    }

    @Test
    void tokenSignedWithAnotherSecretIsRejected() {
        String token = new JwtService("another-secret-another-secret-another-secret-0000",
                Duration.ofHours(24), Clock.fixed(NOW, ZoneOffset.UTC)).issue(student);

        assertThat(at(NOW).parse(token)).isEmpty();
    }

    @Test
    void garbageIsRejected() {
        assertThat(at(NOW).parse("not-a-jwt")).isEmpty();
    }
}
