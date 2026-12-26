package com.partuni.auth;

import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.ConflictException;
import com.partuni.common.error.ForbiddenException;
import com.partuni.common.error.UnauthorizedException;
import com.partuni.common.security.CurrentUser;
import com.partuni.profile.StudentProfile;
import com.partuni.profile.StudentProfileRepository;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.validation.beanvalidation.LocalValidatorFactoryBean;
import org.springframework.web.bind.annotation.ResponseStatus;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.Date;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/** Unit tests for the auth package. */
class AuthGeneratedTest {

    private static final Instant NOW = Instant.parse("2026-01-15T10:00:00Z");
    private static final Duration TTL = Duration.ofHours(24);
    private static final String SECRET = "0123456789abcdef0123456789abcdef";

    private static Clock fixedAt(Instant instant) {
        return Clock.fixed(instant, ZoneOffset.UTC);
    }

    private static Account account(Role role) {
        return Account.register("ann@example.com", "stored-hash", role, NOW);
    }

    private static List<String> violations(Object request) {
        try (LocalValidatorFactoryBean validator = new LocalValidatorFactoryBean()) {
            validator.afterPropertiesSet();
            return validator.validate(request).stream()
                    .map(v -> v.getPropertyPath() + ": " + v.getMessage())
                    .toList();
        }
    }

    @Nested
    class AccountTests {
        @Test
        void Account_registerCreatesAnActiveAccountWithTheGivenValues() {
            Account account = account(Role.RECRUITER);

            assertThat(account.getId()).isNotNull();
            assertThat(account.getEmail()).isEqualTo("ann@example.com");
            assertThat(account.getPasswordHash()).isEqualTo("stored-hash");
            assertThat(account.getRole()).isEqualTo(Role.RECRUITER);
            assertThat(account.getState()).isEqualTo(AccountState.ACTIVE);
            assertThat(account.getCreatedAt()).isEqualTo(NOW);
            assertThat(account.isActive()).isTrue();
        }

        @Test
        void Account_registerGivesEveryAccountItsOwnId() {
            assertThat(account(Role.STUDENT).getId()).isNotEqualTo(account(Role.STUDENT).getId());
        }

        @Test
        void Account_registerDoesNotValidateItsArguments() {
            // The factory relies on its callers for validation and accepts nulls.
            Account account = Account.register(null, null, null, null);

            assertThat(account.getEmail()).isNull();
            assertThat(account.getRole()).isNull();
            assertThat(account.isActive()).isTrue();
        }

        @Test
        void Account_suspendAndReactivateSwitchTheStateAndAreRepeatable() {
            Account account = account(Role.STUDENT);

            account.suspend();
            account.suspend();
            assertThat(account.getState()).isEqualTo(AccountState.SUSPENDED);
            assertThat(account.isActive()).isFalse();

            account.reactivate();
            account.reactivate();
            assertThat(account.getState()).isEqualTo(AccountState.ACTIVE);
            assertThat(account.isActive()).isTrue();
        }
    }

    @Nested
    class AccountRepositoryTests {
        @Test
        void AccountRepository_isAJpaRepository() {
            assertThat(JpaRepository.class).isAssignableFrom(AccountRepository.class);
        }

        @Test
        void AccountRepository_declaresTheEmailQueries() throws NoSuchMethodException {
            assertThat(AccountRepository.class.getMethod("findByEmail", String.class).getReturnType())
                    .isEqualTo(Optional.class);
            assertThat(AccountRepository.class.getMethod("existsByEmail", String.class).getReturnType())
                    .isEqualTo(boolean.class);
        }
    }

    @Nested
    class AccountStateTests {
        @Test
        void AccountState_hasOnlyActiveAndSuspended() {
            assertThat(AccountState.values()).containsExactly(AccountState.ACTIVE, AccountState.SUSPENDED);
        }

        @Test
        void AccountState_hasNoLockedValue() {
            assertThatThrownBy(() -> AccountState.valueOf("LOCKED")).isInstanceOf(IllegalArgumentException.class);
        }
    }

    @Nested
    class RoleTests {
        @Test
        void Role_hasThreeRoles() {
            assertThat(Role.values()).containsExactly(Role.STUDENT, Role.RECRUITER, Role.ADMINISTRATOR);
        }

        @Test
        void Role_namesAreCaseSensitive() {
            assertThatThrownBy(() -> Role.valueOf("student")).isInstanceOf(IllegalArgumentException.class);
        }
    }

    @Nested
    class AuthControllerTests {
        private final AuthService service = mock(AuthService.class);
        private final AuthController controller = new AuthController(service);

        @Test
        void AuthController_registerDelegatesToTheService() {
            RegisterRequest request = new RegisterRequest("Ann", "ann@example.com", "password1", Role.STUDENT);

            controller.register(request);

            verify(service).register(request);
        }

        @Test
        void AuthController_registerAnswersWithCreated() throws NoSuchMethodException {
            ResponseStatus status = AuthController.class.getMethod("register", RegisterRequest.class)
                    .getAnnotation(ResponseStatus.class);

            assertThat(status.value()).isEqualTo(HttpStatus.CREATED);
        }

        @Test
        void AuthController_loginReturnsTheServiceResponse() {
            LoginRequest request = new LoginRequest("ann@example.com", "password1");
            LoginResponse response = new LoginResponse("token", Role.STUDENT, UUID.randomUUID());
            when(service.login(request)).thenReturn(response);

            assertThat(controller.login(request)).isSameAs(response);
        }

        @Test
        void AuthController_letsServiceErrorsPropagate() {
            RegisterRequest register = new RegisterRequest("Ann", "ann@example.com", "password1", Role.STUDENT);
            LoginRequest login = new LoginRequest("ann@example.com", "password1");
            doThrow(new ConflictException("taken")).when(service).register(register);
            when(service.login(login)).thenThrow(new UnauthorizedException("no"));

            assertThatThrownBy(() -> controller.register(register)).isInstanceOf(ConflictException.class);
            assertThatThrownBy(() -> controller.login(login)).isInstanceOf(UnauthorizedException.class);
        }
    }

    @Nested
    class AuthServiceTests {
        private final AccountRepository accounts = mock(AccountRepository.class);
        private final StudentProfileRepository profiles = mock(StudentProfileRepository.class);
        private final PasswordEncoder encoder = mock(PasswordEncoder.class);
        private final JwtService jwt = mock(JwtService.class);
        private AuthService service;

        @BeforeEach
        void setUp() {
            when(encoder.encode(anyString())).thenAnswer(invocation -> {
                String raw = invocation.getArgument(0);
                return raw.startsWith("timing-equalizer-") ? "dummy-hash" : "encoded:" + raw;
            });
            service = new AuthService(accounts, profiles, encoder, jwt, fixedAt(NOW));
        }

        private RegisterRequest registration(String password, Role role) {
            return new RegisterRequest("Ann Lee", "ann@example.com", password, role);
        }

        private Account savedAccount() {
            ArgumentCaptor<Account> captor = ArgumentCaptor.forClass(Account.class);
            verify(accounts).saveAndFlush(captor.capture());
            return captor.getValue();
        }

        private Account existing(boolean passwordMatches) {
            Account account = account(Role.STUDENT);
            when(accounts.findByEmail("ann@example.com")).thenReturn(Optional.of(account));
            when(encoder.matches("password1", "stored-hash")).thenReturn(passwordMatches);
            return account;
        }

        @Test
        void AuthService_registerSavesAStudentAccountAndProfile() {
            service.register(registration("password1", Role.STUDENT));

            Account account = savedAccount();
            assertThat(account.getEmail()).isEqualTo("ann@example.com");
            assertThat(account.getPasswordHash()).isEqualTo("encoded:password1");
            assertThat(account.getRole()).isEqualTo(Role.STUDENT);
            assertThat(account.getCreatedAt()).isEqualTo(NOW);
            ArgumentCaptor<StudentProfile> profile = ArgumentCaptor.forClass(StudentProfile.class);
            verify(profiles).save(profile.capture());
            assertThat(profile.getValue().getStudentAccountId()).isEqualTo(account.getId());
            assertThat(profile.getValue().getFullName()).isEqualTo("Ann Lee");
            assertThat(profile.getValue().getContactEmail()).isEqualTo("ann@example.com");
        }

        @Test
        void AuthService_registerCreatesNoProfileForARecruiter() {
            service.register(registration("password1", Role.RECRUITER));

            assertThat(savedAccount().getRole()).isEqualTo(Role.RECRUITER);
            verifyNoInteractions(profiles);
        }

        @Test
        void AuthService_registerRefusesTheAdministratorRole() {
            assertThatThrownBy(() -> service.register(registration("password1", Role.ADMINISTRATOR)))
                    .isInstanceOf(BadRequestException.class)
                    .satisfies(e -> assertThat(((BadRequestException) e).getFields()).containsKey("role"));
            verifyNoInteractions(accounts, profiles);
        }

        @Test
        void AuthService_registerAcceptsA72BytePassword() {
            String password = "é".repeat(36);

            service.register(registration(password, Role.RECRUITER));

            assertThat(savedAccount().getPasswordHash()).isEqualTo("encoded:" + password);
        }

        @Test
        void AuthService_registerRefusesPasswordsOver72Bytes() {
            for (String password : List.of("a".repeat(73), "é".repeat(37))) {
                assertThatThrownBy(() -> service.register(registration(password, Role.STUDENT)))
                        .isInstanceOf(BadRequestException.class)
                        .satisfies(e -> assertThat(((BadRequestException) e).getFields()).containsKey("password"));
            }
            verifyNoInteractions(accounts, profiles);
        }

        @Test
        void AuthService_registerRefusesAKnownEmail() {
            when(accounts.existsByEmail("ann@example.com")).thenReturn(true);

            assertThatThrownBy(() -> service.register(registration("password1", Role.STUDENT)))
                    .isInstanceOf(ConflictException.class)
                    .hasMessage("An account with this email already exists");
            verify(accounts, never()).saveAndFlush(any());
            verifyNoInteractions(profiles);
        }

        @Test
        void AuthService_registerReportsAnIntegrityViolationAsAConflict() {
            // Possible defect: any integrity violation, not only a duplicate email, is reported this way.
            when(accounts.saveAndFlush(any(Account.class)))
                    .thenThrow(new DataIntegrityViolationException("constraint"));

            assertThatThrownBy(() -> service.register(registration("password1", Role.STUDENT)))
                    .isInstanceOf(ConflictException.class)
                    .hasMessage("An account with this email already exists");
            verifyNoInteractions(profiles);
        }

        @Test
        void AuthService_registerLetsAProfileSaveFailurePropagate() {
            when(profiles.save(any(StudentProfile.class))).thenThrow(new IllegalStateException("down"));

            assertThatThrownBy(() -> service.register(registration("password1", Role.STUDENT)))
                    .isInstanceOf(IllegalStateException.class)
                    .hasMessage("down");
        }

        @Test
        void AuthService_loginReturnsATokenRoleAndUserId() {
            Account account = existing(true);
            when(jwt.issue(account)).thenReturn("signed-token");

            LoginResponse response = service.login(new LoginRequest("ann@example.com", "password1"));

            assertThat(response).isEqualTo(new LoginResponse("signed-token", Role.STUDENT, account.getId()));
        }

        @Test
        void AuthService_loginRefusesAWrongPassword() {
            existing(false);

            assertThatThrownBy(() -> service.login(new LoginRequest("ann@example.com", "password1")))
                    .isInstanceOf(UnauthorizedException.class)
                    .hasMessage("Wrong email or password");
            verifyNoInteractions(jwt);
        }

        @Test
        void AuthService_loginComparesAnUnknownEmailWithTheDummyHash() {
            when(encoder.matches("password1", "dummy-hash")).thenReturn(true);

            assertThatThrownBy(() -> service.login(new LoginRequest("who@example.com", "password1")))
                    .isInstanceOf(UnauthorizedException.class)
                    .hasMessage("Wrong email or password");
            verify(encoder).matches("password1", "dummy-hash");
            verifyNoInteractions(jwt);
        }

        @Test
        void AuthService_loginRefusesASuspendedAccountWithTheRightPassword() {
            existing(true).suspend();

            assertThatThrownBy(() -> service.login(new LoginRequest("ann@example.com", "password1")))
                    .isInstanceOf(ForbiddenException.class)
                    .hasMessage("This account is suspended");
            verifyNoInteractions(jwt);
        }

        @Test
        void AuthService_loginHidesTheSuspensionFromAWrongPassword() {
            existing(false).suspend();

            assertThatThrownBy(() -> service.login(new LoginRequest("ann@example.com", "password1")))
                    .isInstanceOf(UnauthorizedException.class);
        }

        @Test
        void AuthService_loginPassesA72BytePasswordToTheEncoder() {
            String password = "a".repeat(72);
            Account account = account(Role.RECRUITER);
            when(accounts.findByEmail("ann@example.com")).thenReturn(Optional.of(account));
            when(encoder.matches(password, "stored-hash")).thenReturn(true);
            when(jwt.issue(account)).thenReturn("t");

            assertThat(service.login(new LoginRequest("ann@example.com", password)).token()).isEqualTo("t");
        }

        @Test
        void AuthService_loginRefusesAnOverlongPasswordEvenIfTheEncoderMatches() {
            when(accounts.findByEmail("ann@example.com")).thenReturn(Optional.of(account(Role.STUDENT)));
            when(encoder.matches("", "stored-hash")).thenReturn(true);

            assertThatThrownBy(() -> service.login(new LoginRequest("ann@example.com", "a".repeat(73))))
                    .isInstanceOf(UnauthorizedException.class);
            verify(encoder).matches("", "stored-hash");
            verifyNoInteractions(jwt);
        }
    }

    @Nested
    class JwtServiceTests {
        private final JwtService service = new JwtService(SECRET, TTL, fixedAt(NOW));

        private String signed(String subject, Object role) {
            return Jwts.builder()
                    .subject(subject)
                    .claim("role", role)
                    .expiration(Date.from(NOW.plusSeconds(60)))
                    .signWith(Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8)))
                    .compact();
        }

        private String header(String token) {
            return new String(Base64.getUrlDecoder().decode(token.split("\\.")[0]), StandardCharsets.UTF_8);
        }

        @Test
        void JwtService_parsesTheTokenItIssued() {
            Account account = account(Role.RECRUITER);

            String token = service.issue(account);

            assertThat(header(token)).contains("HS256");
            assertThat(service.parse(token)).contains(new CurrentUser(account.getId(), Role.RECRUITER));
        }

        @Test
        void JwtService_usesAStrongerAlgorithmForALongerSecret() {
            // Differs from the class comment (D4: HS256): the algorithm follows the secret length.
            JwtService longKey = new JwtService(SECRET + SECRET, TTL, fixedAt(NOW));

            assertThat(header(longKey.issue(account(Role.STUDENT)))).contains("HS512");
        }

        @Test
        void JwtService_rejectsASecretShorterThan32Bytes() {
            assertThatThrownBy(() -> new JwtService(SECRET.substring(1), TTL, fixedAt(NOW)))
                    .isInstanceOf(JwtException.class);
        }

        @Test
        void JwtService_acceptsATokenJustBeforeExpiry() {
            String token = service.issue(account(Role.STUDENT));
            JwtService later = new JwtService(SECRET, TTL, fixedAt(NOW.plus(TTL).minusSeconds(1)));

            assertThat(later.parse(token)).isPresent();
        }

        @Test
        void JwtService_rejectsAnExpiredToken() {
            String token = service.issue(account(Role.STUDENT));
            JwtService later = new JwtService(SECRET, TTL, fixedAt(NOW.plus(TTL).plusSeconds(1)));

            assertThat(later.parse(token)).isEmpty();
        }

        @Test
        void JwtService_rejectsATokenSignedWithAnotherKey() {
            JwtService other = new JwtService("z".repeat(32), TTL, fixedAt(NOW));

            assertThat(service.parse(other.issue(account(Role.STUDENT)))).isEmpty();
        }

        @Test
        void JwtService_rejectsAnUnsignedToken() {
            String token = Jwts.builder().subject(UUID.randomUUID().toString()).claim("role", "STUDENT").compact();

            assertThat(service.parse(token)).isEmpty();
        }

        @Test
        void JwtService_rejectsMalformedEmptyAndNullTokens() {
            assertThat(service.parse("not-a-token")).isEmpty();
            assertThat(service.parse("")).isEmpty();
            assertThat(service.parse(null)).isEmpty();
        }

        @Test
        void JwtService_rejectsMissingOrInvalidClaims() {
            String id = UUID.randomUUID().toString();

            assertThat(service.parse(signed(null, "STUDENT"))).isEmpty();
            assertThat(service.parse(signed("not-a-uuid", "STUDENT"))).isEmpty();
            assertThat(service.parse(signed(id, null))).isEmpty();
            assertThat(service.parse(signed(id, "OWNER"))).isEmpty();
            assertThat(service.parse(signed(id, 7))).isEmpty();
        }

        @Test
        void JwtService_issueFailsForAnAccountWithoutARole() {
            Account account = account(null);

            assertThatThrownBy(() -> service.issue(account)).isInstanceOf(NullPointerException.class);
        }
    }

    @Nested
    class LoginRequestTests {
        @Test
        void LoginRequest_normalizesTheEmailButNotThePassword() {
            LoginRequest request = new LoginRequest("  Ann@Example.COM ", " Secret ");

            assertThat(request.email()).isEqualTo("ann@example.com");
            assertThat(request.password()).isEqualTo(" Secret ");
            assertThat(violations(request)).isEmpty();
        }

        @Test
        void LoginRequest_requiresEmailAndPassword() {
            LoginRequest request = new LoginRequest(null, null);

            assertThat(request.email()).isNull();
            assertThat(violations(request))
                    .containsExactlyInAnyOrder("email: Email is required", "password: Password is required");
        }

        @Test
        void LoginRequest_rejectsAMalformedEmailAndABlankPassword() {
            assertThat(violations(new LoginRequest("ann@example", "   ")))
                    .containsExactlyInAnyOrder("email: Invalid email", "password: Password is required");
        }
    }

    @Nested
    class LoginResponseTests {
        @Test
        void LoginResponse_exposesItsComponents() {
            UUID id = UUID.randomUUID();
            LoginResponse response = new LoginResponse("token", Role.STUDENT, id);

            assertThat(response.token()).isEqualTo("token");
            assertThat(response.role()).isEqualTo(Role.STUDENT);
            assertThat(response.userId()).isEqualTo(id);
        }

        @Test
        void LoginResponse_acceptsNullComponents() {
            LoginResponse response = new LoginResponse(null, null, null);

            assertThat(response.token()).isNull();
            assertThat(response.role()).isNull();
            assertThat(response.userId()).isNull();
        }
    }

    @Nested
    class RegisterRequestTests {
        private RegisterRequest request(String name, String email, String password) {
            return new RegisterRequest(name, email, password, Role.STUDENT);
        }

        private String emailOfLength(int length) {
            return "a".repeat(length - "@x.co".length()) + "@x.co";
        }

        @Test
        void RegisterRequest_trimsTheNameAndNormalizesTheEmail() {
            RegisterRequest request = request("  Ann Lee ", " ANN@Example.com ", " password ");

            assertThat(request.fullName()).isEqualTo("Ann Lee");
            assertThat(request.email()).isEqualTo("ann@example.com");
            assertThat(request.password()).isEqualTo(" password ");
            assertThat(violations(request)).isEmpty();
        }

        @Test
        void RegisterRequest_requiresEveryField() {
            RegisterRequest request = new RegisterRequest(null, null, null, null);

            assertThat(request.fullName()).isNull();
            assertThat(request.email()).isNull();
            assertThat(violations(request)).containsExactlyInAnyOrder(
                    "fullName: Full name is required",
                    "email: Email is required",
                    "password: Password is required",
                    "role: Role is required");
        }

        @Test
        void RegisterRequest_acceptsValuesAtTheLimits() {
            assertThat(violations(request("n".repeat(200), emailOfLength(254), "p".repeat(8)))).isEmpty();
            assertThat(violations(request("n", "a@b.c", "p".repeat(72)))).isEmpty();
        }

        @Test
        void RegisterRequest_rejectsValuesBeyondTheLimits() {
            assertThat(violations(request("n".repeat(201), emailOfLength(255), "p".repeat(7))))
                    .containsExactlyInAnyOrder(
                            "fullName: Full name is too long",
                            "email: Email is too long",
                            "password: Password must be 8 to 72 characters");
            assertThat(violations(request("Ann", "ann@example.com", "p".repeat(73))))
                    .containsExactly("password: Password must be 8 to 72 characters");
        }

        @Test
        void RegisterRequest_rejectsABlankNameAndAMalformedEmail() {
            assertThat(violations(request("   ", "ann.example.com", "password1")))
                    .containsExactlyInAnyOrder("fullName: Full name is required", "email: Invalid email");
        }
    }
}
