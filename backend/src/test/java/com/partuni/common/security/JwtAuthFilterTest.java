package com.partuni.common.security;

import com.partuni.auth.Account;
import com.partuni.auth.AccountRepository;
import com.partuni.auth.JwtService;
import com.partuni.auth.Role;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/** Unit tests for bearer-token authentication: the account is reloaded on every request. */
class JwtAuthFilterTest {
    private static final Instant NOW = Instant.parse("2026-12-22T00:00:00Z");

    private final JwtService jwt = new JwtService("unit-test-secret-unit-test-secret-unit-test", Duration.ofHours(1),
            Clock.fixed(NOW, ZoneOffset.UTC));
    private final AccountRepository accounts = mock(AccountRepository.class);
    private final JwtAuthFilter filter = new JwtAuthFilter(jwt, accounts);
    private final Account account = Account.register("a@partuni.test", "hash", Role.RECRUITER, NOW);

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
    }

    private Authentication run(String authorization) throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        if (authorization != null) request.addHeader("Authorization", authorization);
        MockFilterChain chain = new MockFilterChain();
        filter.doFilter(request, new MockHttpServletResponse(), chain);
        assertThat(chain.getRequest()).as("the chain always continues").isNotNull();
        return SecurityContextHolder.getContext().getAuthentication();
    }

    @Test
    void aValidTokenOfAnActiveAccountAuthenticatesWithItsRole() throws Exception {
        when(accounts.findById(account.getId())).thenReturn(Optional.of(account));

        Authentication auth = run("Bearer " + jwt.issue(account));

        assertThat(auth.getPrincipal()).isEqualTo(new CurrentUser(account.getId(), Role.RECRUITER));
        assertThat(auth.getAuthorities()).extracting(Object::toString).containsExactly("ROLE_RECRUITER");
    }

    @Test
    void aSuspendedAccountLosesAccessEvenWithAValidToken() throws Exception {
        when(accounts.findById(account.getId())).thenReturn(Optional.of(account));
        String token = jwt.issue(account);
        account.suspend();

        assertThat(run("Bearer " + token)).isNull();
    }

    @Test
    void aDeletedAccountABadTokenAndAMissingHeaderStayAnonymous() throws Exception {
        String token = jwt.issue(account);
        when(accounts.findById(account.getId())).thenReturn(Optional.empty());

        assertThat(run("Bearer " + token)).isNull();
        assertThat(run("Bearer not-a-token")).isNull();
        assertThat(run("Basic abc")).isNull();
        assertThat(run(null)).isNull();
    }
}
