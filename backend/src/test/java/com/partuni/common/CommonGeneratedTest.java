package com.partuni.common;

import com.partuni.auth.Account;
import com.partuni.auth.AccountRepository;
import com.partuni.auth.JwtService;
import com.partuni.auth.Role;
import com.partuni.common.config.TimeConfig;
import com.partuni.common.error.ApiException;
import com.partuni.common.error.BadRequestException;
import com.partuni.common.error.ConflictException;
import com.partuni.common.error.ErrorBody;
import com.partuni.common.error.ForbiddenException;
import com.partuni.common.error.GlobalExceptionHandler;
import com.partuni.common.error.NotFoundException;
import com.partuni.common.error.UnauthorizedException;
import com.partuni.common.security.CurrentUser;
import com.partuni.common.security.JwtAuthFilter;
import com.partuni.common.security.SecurityConfig;
import com.partuni.common.storage.DatabaseCVStorage;
import com.partuni.common.web.PageParams;
import jakarta.servlet.Filter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.Answers;
import org.mockito.ArgumentCaptor;
import org.mockito.ArgumentMatchers;
import org.mockito.InOrder;
import org.springframework.core.MethodParameter;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AuthorizeHttpRequestsConfigurer;
import org.springframework.security.config.annotation.web.configurers.CsrfConfigurer;
import org.springframework.security.config.annotation.web.configurers.ExceptionHandlingConfigurer;
import org.springframework.security.config.annotation.web.configurers.FormLoginConfigurer;
import org.springframework.security.config.annotation.web.configurers.HttpBasicConfigurer;
import org.springframework.security.config.annotation.web.configurers.LogoutConfigurer;
import org.springframework.security.config.annotation.web.configurers.SessionManagementConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.DefaultSecurityFilterChain;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.validation.BindingResult;
import org.springframework.validation.FieldError;
import org.springframework.web.ErrorResponseException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.MultipartException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.io.IOException;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/** Unit tests for the common package. Package-private Spring methods are reached by reflection. */
class CommonGeneratedTest {

    @Nested
    class TimeConfigTests {
        @Test
        void TimeConfig_clockIsUtcAndTicksInMicroseconds() {
            Clock clock = ReflectionTestUtils.invokeMethod(new TimeConfig(), "clock");

            assertThat(clock.getZone()).isEqualTo(ZoneOffset.UTC);
            assertThat(clock).isEqualTo(Clock.tick(Clock.systemUTC(), Duration.ofNanos(1_000)));
            assertThat(clock.instant().getNano() % 1_000).isZero();
        }
    }

    @Nested
    class EmailsTests {
        @ParameterizedTest
        @ValueSource(strings = {"a@b.co", "first.last+tag@sub.example.com"})
        void Emails_acceptsOrdinaryAddresses(String email) {
            assertThat(Emails.isValid(email)).isTrue();
        }

        @ParameterizedTest
        @NullAndEmptySource
        @ValueSource(strings = {"plain", "a@b", "@b.co", "a@.co", "a@b.", "a@@b.co", "a b@c.co", " a@b.co", "a@b.co "})
        void Emails_rejectsMalformedAddresses(String email) {
            assertThat(Emails.isValid(email)).isFalse();
        }

        @Test
        void Emails_lengthLimitIs254() {
            String domain = "@example.com";
            String longest = "a".repeat(254 - domain.length()) + domain;

            assertThat(Emails.isValid(longest)).isTrue();
            assertThat(Emails.isValid("a" + longest)).isFalse();
        }

        @Test
        void Emails_acceptsConsecutiveDotsInTheDomain() {
            // Looks like a defect: an empty domain label is not a valid address.
            assertThat(Emails.isValid("a@b..co")).isTrue();
        }

        @Test
        void Emails_normalizeTrimsAndLowercases() {
            assertThat(Emails.normalize("  John@Example.COM \t")).isEqualTo("john@example.com");
            assertThat(Emails.normalize("   ")).isEmpty();
            assertThat(Emails.normalize(null)).isNull();
        }

        @Test
        void Emails_normalizeIgnoresTheDefaultLocale() {
            Locale previous = Locale.getDefault();
            try {
                Locale.setDefault(Locale.forLanguageTag("tr-TR"));
                assertThat(Emails.normalize("INFO@X.COM")).isEqualTo("info@x.com");
            } finally {
                Locale.setDefault(previous);
            }
        }
    }

    @Nested
    class PhonesTests {
        @ParameterizedTest
        @ValueSource(strings = {"0912345678", "+84912345678", "091 234.56-78", "(+84) 912 345 678", "091\t2345678"})
        void Phones_acceptsVietnameseNumbers(String phone) {
            assertThat(Phones.isValid(phone)).isTrue();
        }

        @ParameterizedTest
        @NullAndEmptySource
        @ValueSource(strings = {"   ", "091234567", "09123456789", "+8491234567", "+849123456789",
                "84912345678", "1912345678", "09123abc78", "091/2345678"})
        void Phones_rejectsOtherInput(String phone) {
            assertThat(Phones.isValid(phone)).isFalse();
        }

        @Test
        void Phones_normalizeRemovesSeparators() {
            assertThat(Phones.normalize(" (091) 234.56-78 ")).isEqualTo("0912345678");
        }

        @Test
        void Phones_normalizeTurnsNullAndBlankIntoNull() {
            assertThat(Phones.normalize(null)).isNull();
            assertThat(Phones.normalize("")).isNull();
            assertThat(Phones.normalize("  ")).isNull();
        }

        @Test
        void Phones_normalizeReturnsEmptyForSeparatorsOnly() {
            // Looks like a defect: input with no digits yields "" instead of null.
            assertThat(Phones.normalize("-.()")).isEmpty();
        }

        @Test
        void Phones_messageDescribesTheRule() {
            assertThat(Phones.MESSAGE)
                    .isEqualTo("Phone must be 0 followed by 9 digits, or +84 followed by 9 digits.");
        }
    }

    @Nested
    class ApiExceptionTests {
        @Test
        void ApiException_keepsStatusMessageAndACopyOfFields() {
            Map<String, String> source = new HashMap<>(Map.of("a", "b"));
            ApiException e = new ApiException(HttpStatus.BAD_REQUEST, "Bad", source);
            source.put("c", "d");

            assertThat(e.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
            assertThat(e.getMessage()).isEqualTo("Bad");
            assertThat(e.getFields()).containsExactly(Map.entry("a", "b"));
            assertThatThrownBy(() -> e.getFields().put("x", "y"))
                    .isInstanceOf(UnsupportedOperationException.class);
        }

        @Test
        void ApiException_turnsNullAndEmptyFieldsIntoNull() {
            assertThat(new ApiException(HttpStatus.CONFLICT, "m", null).getFields()).isNull();
            assertThat(new ApiException(HttpStatus.CONFLICT, "m", Map.of()).getFields()).isNull();
        }

        @Test
        void ApiException_rejectsANullFieldValue() {
            Map<String, String> fields = new HashMap<>();
            fields.put("a", null);

            assertThatThrownBy(() -> new ApiException(HttpStatus.BAD_REQUEST, "m", fields))
                    .isInstanceOf(NullPointerException.class);
        }

        @Test
        void BadRequestException_is400WithOptionalFields() {
            BadRequestException plain = new BadRequestException("m");
            BadRequestException detailed = new BadRequestException("m", Map.of("f", "bad"));

            assertThat(plain.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
            assertThat(plain.getFields()).isNull();
            assertThat(detailed.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
            assertThat(detailed.getFields()).containsExactly(Map.entry("f", "bad"));
        }

        @Test
        void ConflictException_is409() {
            assertStatus(new ConflictException("m"), HttpStatus.CONFLICT);
        }

        @Test
        void ForbiddenException_is403() {
            assertStatus(new ForbiddenException("m"), HttpStatus.FORBIDDEN);
        }

        @Test
        void NotFoundException_is404() {
            assertStatus(new NotFoundException("m"), HttpStatus.NOT_FOUND);
        }

        @Test
        void UnauthorizedException_is401() {
            assertStatus(new UnauthorizedException("m"), HttpStatus.UNAUTHORIZED);
        }

        private void assertStatus(ApiException e, HttpStatus status) {
            assertThat(e.getStatus()).isEqualTo(status);
            assertThat(e.getMessage()).isEqualTo("m");
            assertThat(e.getFields()).isNull();
        }
    }

    @Nested
    class ErrorBodyTests {
        @Test
        void ErrorBody_ofHasNoFields() {
            assertThat(ErrorBody.of("m")).isEqualTo(new ErrorBody("m", null));
        }
    }

    @Nested
    class GlobalExceptionHandlerTests {
        private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

        private ResponseEntity<ErrorBody> handle(String method, Exception e) {
            return ReflectionTestUtils.invokeMethod(handler, method, e);
        }

        private void assertResponse(ResponseEntity<ErrorBody> response, HttpStatus status,
                                    String message, Map<String, String> fields) {
            assertThat(response.getStatusCode()).isEqualTo(status);
            assertThat(response.getBody()).isEqualTo(new ErrorBody(message, fields));
        }

        @Test
        void GlobalExceptionHandler_keepsFieldsOnA400() {
            assertResponse(handle("api", new BadRequestException("Bad", Map.of("a", "b"))),
                    HttpStatus.BAD_REQUEST, "Bad", Map.of("a", "b"));
        }

        @Test
        void GlobalExceptionHandler_dropsFieldsOnOtherStatuses() {
            assertResponse(handle("api", new ApiException(HttpStatus.CONFLICT, "Taken", Map.of("a", "b"))),
                    HttpStatus.CONFLICT, "Taken", null);
        }

        @Test
        void GlobalExceptionHandler_mapsAStaleWriteTo409() {
            assertResponse(handle("staleWrite", new ObjectOptimisticLockingFailureException(String.class, "id")),
                    HttpStatus.CONFLICT, "This item changed since you opened it; reload and try again", null);
        }

        @Test
        void GlobalExceptionHandler_keepsTheFirstMessagePerInvalidField() {
            MethodArgumentNotValidException e = mock(MethodArgumentNotValidException.class);
            BindingResult result = mock(BindingResult.class);
            when(e.getBindingResult()).thenReturn(result);
            when(result.getFieldErrors()).thenReturn(List.of(
                    new FieldError("o", "email", "first"),
                    new FieldError("o", "email", "second"),
                    new FieldError("o", "name", "Required")));

            assertResponse(handle("invalid", e), HttpStatus.BAD_REQUEST, "Invalid data",
                    Map.of("email", "first", "name", "Required"));
        }

        @Test
        void GlobalExceptionHandler_omitsFieldsWhenThereAreNoFieldErrors() {
            MethodArgumentNotValidException e = mock(MethodArgumentNotValidException.class);
            BindingResult result = mock(BindingResult.class);
            when(e.getBindingResult()).thenReturn(result);
            when(result.getFieldErrors()).thenReturn(List.of());

            assertResponse(handle("invalid", e), HttpStatus.BAD_REQUEST, "Invalid data", null);
        }

        @Test
        void GlobalExceptionHandler_reportsAMalformedBody() {
            assertResponse(handle("unreadable", mock(HttpMessageNotReadableException.class)),
                    HttpStatus.BAD_REQUEST, "Malformed request body", null);
        }

        private MethodArgumentTypeMismatchException mismatch(boolean pathVariable) {
            MethodArgumentTypeMismatchException e = mock(MethodArgumentTypeMismatchException.class);
            MethodParameter parameter = mock(MethodParameter.class);
            when(e.getParameter()).thenReturn(parameter);
            when(e.getName()).thenReturn("id");
            when(parameter.hasParameterAnnotation(PathVariable.class)).thenReturn(pathVariable);
            return e;
        }

        @Test
        void GlobalExceptionHandler_treatsAnUnparsablePathIdAsNotFound() {
            assertResponse(handle("typeMismatch", mismatch(true)), HttpStatus.NOT_FOUND, "Not found", null);
        }

        @Test
        void GlobalExceptionHandler_reportsAnUnparsableQueryValue() {
            assertResponse(handle("typeMismatch", mismatch(false)),
                    HttpStatus.BAD_REQUEST, "Invalid data", Map.of("id", "Invalid value"));
        }

        @Test
        void GlobalExceptionHandler_reportsAMissingParameter() {
            assertResponse(handle("missingParam", new MissingServletRequestParameterException("q", "String")),
                    HttpStatus.BAD_REQUEST, "Invalid data", Map.of("q", "Required"));
        }

        @Test
        void GlobalExceptionHandler_reportsAMissingPart() {
            assertResponse(handle("missingPart", new MissingServletRequestPartException("file")),
                    HttpStatus.BAD_REQUEST, "Invalid data", Map.of("file", "Required"));
        }

        @Test
        void GlobalExceptionHandler_reportsAnOversizedUpload() {
            assertResponse(handle("tooLarge", new MaxUploadSizeExceededException(10L)),
                    HttpStatus.BAD_REQUEST, "The file is larger than 10 MB", Map.of("file", "Larger than 10 MB"));
        }

        @Test
        void GlobalExceptionHandler_mapsAnUnknownRouteTo404() {
            assertResponse(handle("noRoute", mock(NoResourceFoundException.class)),
                    HttpStatus.NOT_FOUND, "Not found", null);
        }

        @Test
        void GlobalExceptionHandler_mapsAWrongMethodTo405() {
            assertResponse(handle("method", new HttpRequestMethodNotSupportedException("PATCH")),
                    HttpStatus.METHOD_NOT_ALLOWED, "Method not allowed", null);
        }

        @Test
        void GlobalExceptionHandler_mapsAnUnsupportedContentTypeTo400() {
            assertResponse(handle("mediaType", new HttpMediaTypeNotSupportedException("bad")),
                    HttpStatus.BAD_REQUEST, "Unsupported content type", null);
        }

        @Test
        void GlobalExceptionHandler_reportsAMalformedUpload() {
            assertResponse(handle("multipart", new MultipartException("broken")),
                    HttpStatus.BAD_REQUEST, "Malformed upload", Map.of("file", "Could not read the uploaded file"));
        }

        @Test
        void GlobalExceptionHandler_keepsAFrameworkClientStatusAndDetail() {
            ErrorResponseException e = new ErrorResponseException(HttpStatus.NOT_ACCEPTABLE);
            e.getBody().setDetail("Cannot produce that");

            assertResponse(handle("unexpected", e), HttpStatus.NOT_ACCEPTABLE, "Cannot produce that", null);
        }

        @Test
        void GlobalExceptionHandler_usesADefaultMessageWithoutDetail() {
            assertResponse(handle("unexpected", new ErrorResponseException(HttpStatus.NOT_ACCEPTABLE)),
                    HttpStatus.NOT_ACCEPTABLE, "Invalid request", null);
        }

        @Test
        void GlobalExceptionHandler_hidesServerErrors() {
            assertResponse(handle("unexpected", new IllegalStateException("secret")),
                    HttpStatus.INTERNAL_SERVER_ERROR, "Internal error", null);
            assertResponse(handle("unexpected", new ErrorResponseException(HttpStatus.SERVICE_UNAVAILABLE)),
                    HttpStatus.INTERNAL_SERVER_ERROR, "Internal error", null);
        }
    }

    @Nested
    class JwtAuthFilterTests {
        private final JwtService jwtService = mock(JwtService.class);
        private final AccountRepository accounts = mock(AccountRepository.class);
        private final FilterChain chain = mock(FilterChain.class);
        private final MockHttpServletRequest request = new MockHttpServletRequest();
        private final MockHttpServletResponse response = new MockHttpServletResponse();
        private final Account account = Account.register("a@b.co", "hash", Role.RECRUITER, Instant.EPOCH);

        @BeforeEach
        @AfterEach
        void clearContext() {
            SecurityContextHolder.clearContext();
        }

        private void run(String header) throws ServletException, IOException {
            if (header != null) {
                request.addHeader("Authorization", header);
            }
            new JwtAuthFilter(jwtService, accounts).doFilter(request, response, chain);
        }

        private void tokenIsValid() {
            when(jwtService.parse("token"))
                    .thenReturn(Optional.of(new CurrentUser(account.getId(), Role.STUDENT)));
        }

        private Authentication authentication() {
            return SecurityContextHolder.getContext().getAuthentication();
        }

        @Test
        void JwtAuthFilter_authenticatesAnActiveAccountUsingItsStoredRole() throws Exception {
            tokenIsValid();
            when(accounts.findById(account.getId())).thenReturn(Optional.of(account));

            run("Bearer  token ");

            assertThat(authentication().getPrincipal())
                    .isEqualTo(new CurrentUser(account.getId(), Role.RECRUITER));
            assertThat(authentication().getAuthorities()).extracting(GrantedAuthority::getAuthority)
                    .containsExactly("ROLE_RECRUITER");
            verify(chain).doFilter(request, response);
        }

        @Test
        void JwtAuthFilter_ignoresASuspendedAccount() throws Exception {
            account.suspend();
            tokenIsValid();
            when(accounts.findById(account.getId())).thenReturn(Optional.of(account));

            run("Bearer token");

            assertThat(authentication()).isNull();
            verify(chain).doFilter(request, response);
        }

        @Test
        void JwtAuthFilter_ignoresADeletedAccount() throws Exception {
            tokenIsValid();
            when(accounts.findById(account.getId())).thenReturn(Optional.empty());

            run("Bearer token");

            assertThat(authentication()).isNull();
            verify(chain).doFilter(request, response);
        }

        @Test
        void JwtAuthFilter_ignoresAnInvalidToken() throws Exception {
            when(jwtService.parse("bad")).thenReturn(Optional.empty());

            run("Bearer bad");

            assertThat(authentication()).isNull();
            verifyNoInteractions(accounts);
            verify(chain).doFilter(request, response);
        }

        @ParameterizedTest
        @NullAndEmptySource
        // The lowercase scheme is ignored too; HTTP treats scheme names as case-insensitive, so this looks like a defect.
        @ValueSource(strings = {"Basic abc", "Bearer", "bearer token"})
        void JwtAuthFilter_passesThroughWithoutABearerHeader(String header) throws Exception {
            run(header);

            assertThat(authentication()).isNull();
            verifyNoInteractions(jwtService, accounts);
            verify(chain).doFilter(request, response);
        }

        @Test
        void JwtAuthFilter_propagatesARepositoryFailure() {
            tokenIsValid();
            when(accounts.findById(account.getId())).thenThrow(new IllegalStateException("down"));

            assertThatThrownBy(() -> run("Bearer token")).isInstanceOf(IllegalStateException.class);
            verifyNoInteractions(chain);
        }
    }

    @Nested
    @SuppressWarnings({"unchecked", "rawtypes"})
    class SecurityConfigTests {
        private final SecurityConfig config = new SecurityConfig();

        private HttpSecurity configuredHttp(DefaultSecurityFilterChain built) throws Exception {
            HttpSecurity http = mock(HttpSecurity.class, Answers.RETURNS_SELF);
            doReturn(built).when(http).build();
            SecurityFilterChain result = ReflectionTestUtils.invokeMethod(config, "securityFilterChain",
                    http, mock(JwtService.class), mock(AccountRepository.class));
            assertThat(result).isSameAs(built);
            return http;
        }

        @Test
        void SecurityConfig_addsTheJwtFilterAndDisablesStatefulLogin() throws Exception {
            HttpSecurity http = configuredHttp(mock(DefaultSecurityFilterChain.class));

            ArgumentCaptor<Filter> filter = ArgumentCaptor.forClass(Filter.class);
            verify(http).addFilterBefore(filter.capture(), eq(UsernamePasswordAuthenticationFilter.class));
            assertThat(filter.getValue()).isInstanceOf(JwtAuthFilter.class);

            ArgumentCaptor<Customizer> csrf = ArgumentCaptor.forClass(Customizer.class);
            verify(http).csrf(csrf.capture());
            CsrfConfigurer csrfConfigurer = mock(CsrfConfigurer.class);
            csrf.getValue().customize(csrfConfigurer);
            verify(csrfConfigurer).disable();

            ArgumentCaptor<Customizer> session = ArgumentCaptor.forClass(Customizer.class);
            verify(http).sessionManagement(session.capture());
            SessionManagementConfigurer sessionConfigurer = mock(SessionManagementConfigurer.class);
            session.getValue().customize(sessionConfigurer);
            verify(sessionConfigurer).sessionCreationPolicy(SessionCreationPolicy.STATELESS);

            ArgumentCaptor<Customizer> basic = ArgumentCaptor.forClass(Customizer.class);
            verify(http).httpBasic(basic.capture());
            HttpBasicConfigurer basicConfigurer = mock(HttpBasicConfigurer.class);
            basic.getValue().customize(basicConfigurer);
            verify(basicConfigurer).disable();

            ArgumentCaptor<Customizer> form = ArgumentCaptor.forClass(Customizer.class);
            verify(http).formLogin(form.capture());
            FormLoginConfigurer formConfigurer = mock(FormLoginConfigurer.class);
            form.getValue().customize(formConfigurer);
            verify(formConfigurer).disable();

            ArgumentCaptor<Customizer> logout = ArgumentCaptor.forClass(Customizer.class);
            verify(http).logout(logout.capture());
            LogoutConfigurer logoutConfigurer = mock(LogoutConfigurer.class);
            logout.getValue().customize(logoutConfigurer);
            verify(logoutConfigurer).disable();
        }

        @Test
        void SecurityConfig_writesJsonFor401And403() throws Exception {
            HttpSecurity http = configuredHttp(mock(DefaultSecurityFilterChain.class));
            ArgumentCaptor<Customizer> captor = ArgumentCaptor.forClass(Customizer.class);
            verify(http).exceptionHandling(captor.capture());
            ExceptionHandlingConfigurer handling = mock(ExceptionHandlingConfigurer.class, Answers.RETURNS_SELF);
            captor.getValue().customize(handling);

            ArgumentCaptor<AuthenticationEntryPoint> entry = ArgumentCaptor.forClass(AuthenticationEntryPoint.class);
            ArgumentCaptor<AccessDeniedHandler> denied = ArgumentCaptor.forClass(AccessDeniedHandler.class);
            verify(handling).authenticationEntryPoint(entry.capture());
            verify(handling).accessDeniedHandler(denied.capture());

            MockHttpServletResponse unauthorized = new MockHttpServletResponse();
            entry.getValue().commence(new MockHttpServletRequest(), unauthorized, new BadCredentialsException("x"));
            MockHttpServletResponse forbidden = new MockHttpServletResponse();
            denied.getValue().handle(new MockHttpServletRequest(), forbidden, new AccessDeniedException("x"));

            assertJson(unauthorized, 401, "{\"message\":\"Please sign in again\"}");
            assertJson(forbidden, 403, "{\"message\":\"This action is not allowed for your role\"}");
        }

        private void assertJson(MockHttpServletResponse response, int status, String body) throws Exception {
            assertThat(response.getStatus()).isEqualTo(status);
            assertThat(response.getContentType()).startsWith(MediaType.APPLICATION_JSON_VALUE);
            assertThat(response.getCharacterEncoding()).isEqualTo("UTF-8");
            assertThat(response.getContentAsString()).isEqualTo(body);
        }

        @Test
        void SecurityConfig_appliesRoleRulesByPathAndProtectsUnlistedPaths() throws Exception {
            HttpSecurity http = configuredHttp(mock(DefaultSecurityFilterChain.class));
            ArgumentCaptor<Customizer> captor = ArgumentCaptor.forClass(Customizer.class);
            verify(http).authorizeHttpRequests(captor.capture());

            AuthorizeHttpRequestsConfigurer.AuthorizationManagerRequestMatcherRegistry registry =
                    mock(AuthorizeHttpRequestsConfigurer.AuthorizationManagerRequestMatcherRegistry.class);
            AuthorizeHttpRequestsConfigurer.AuthorizedUrl open = authorizedUrl(registry);
            AuthorizeHttpRequestsConfigurer.AuthorizedUrl recruiter = authorizedUrl(registry);
            AuthorizeHttpRequestsConfigurer.AuthorizedUrl admin = authorizedUrl(registry);
            AuthorizeHttpRequestsConfigurer.AuthorizedUrl student = authorizedUrl(registry);
            AuthorizeHttpRequestsConfigurer.AuthorizedUrl rest = authorizedUrl(registry);
            doReturn(open).when(registry).requestMatchers("/health", "/auth/register", "/auth/login", "/error");
            doReturn(recruiter).when(registry).requestMatchers("/recruiter/**");
            doReturn(admin).when(registry).requestMatchers("/admin/**");
            doReturn(student).when(registry)
                    .requestMatchers("/profile/**", "/profile", "/jobs/**", "/cvs/**", "/applications/**");
            doReturn(rest).when(registry).anyRequest();

            captor.getValue().customize(registry);

            verify(open).permitAll();
            verify(recruiter).hasRole("RECRUITER");
            verify(admin).hasRole("ADMINISTRATOR");
            verify(student).hasRole("STUDENT");
            InOrder order = inOrder(student, rest);
            order.verify(student).hasRole("STUDENT");
            order.verify(rest).authenticated();
        }

        private AuthorizeHttpRequestsConfigurer.AuthorizedUrl authorizedUrl(Object registry) {
            return mock(AuthorizeHttpRequestsConfigurer.AuthorizedUrl.class, invocation -> registry);
        }

        @Test
        void SecurityConfig_propagatesABuildFailure() throws Exception {
            HttpSecurity http = mock(HttpSecurity.class, Answers.RETURNS_SELF);
            org.mockito.Mockito.doThrow(new IllegalStateException("boom")).when(http).build();

            assertThatThrownBy(() -> ReflectionTestUtils.invokeMethod(config, "securityFilterChain",
                    http, mock(JwtService.class), mock(AccountRepository.class)))
                    .isInstanceOf(IllegalStateException.class);
        }

        @Test
        void SecurityConfig_configuresCorsForEveryPath() {
            CorsConfigurationSource source = ReflectionTestUtils.invokeMethod(config, "corsConfigurationSource",
                    List.of("http://localhost:*"));

            CorsConfiguration cors = source.getCorsConfiguration(new MockHttpServletRequest("GET", "/jobs/1"));

            assertThat(cors.getAllowedOriginPatterns()).containsExactly("http://localhost:*");
            assertThat(cors.getAllowedMethods()).containsExactly("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS");
            assertThat(cors.getAllowedHeaders()).containsExactly("Authorization", "Content-Type");
            assertThat(cors.getExposedHeaders()).containsExactly("Content-Disposition");
            assertThat(cors.getAllowCredentials()).isFalse();
            assertThat(cors.getMaxAge()).isEqualTo(3600L);
            assertThat(cors.checkOrigin("http://localhost:8081")).isEqualTo("http://localhost:8081");
            assertThat(cors.checkOrigin("http://evil.example")).isNull();
        }

        @Test
        void SecurityConfig_passwordEncoderUsesBcrypt() {
            PasswordEncoder encoder = ReflectionTestUtils.invokeMethod(config, "passwordEncoder");

            String hash = encoder.encode("secret");

            assertThat(encoder).isInstanceOf(BCryptPasswordEncoder.class);
            assertThat(hash).isNotEqualTo("secret");
            assertThat(encoder.matches("secret", hash)).isTrue();
            assertThat(encoder.matches("wrong", hash)).isFalse();
        }
    }

    @Nested
    class DatabaseCVStorageTests {
        private final JdbcTemplate jdbc = mock(JdbcTemplate.class);
        private final DatabaseCVStorage storage = new DatabaseCVStorage(jdbc);
        private final UUID id = UUID.randomUUID();
        private static final String SELECT = "select content from cv_file_content where cv_version_id = ?";

        @Test
        void DatabaseCVStorage_storeInsertsTheBytes() {
            byte[] pdf = {1, 2, 3};

            storage.store(id, pdf);

            verify(jdbc).update("insert into cv_file_content (cv_version_id, content) values (?, ?)", id, pdf);
            assertThat(pdf).containsExactly(1, 2, 3);
        }

        @Test
        void DatabaseCVStorage_storePropagatesADatabaseError() {
            byte[] pdf = {1};
            when(jdbc.update(anyString(), eq(id), eq(pdf)))
                    .thenThrow(new DataIntegrityViolationException("duplicate"));

            assertThatThrownBy(() -> storage.store(id, pdf)).isInstanceOf(DataIntegrityViolationException.class);
        }

        @Test
        void DatabaseCVStorage_loadReturnsTheStoredBytes() {
            byte[] pdf = {4, 5};
            when(jdbc.query(eq(SELECT), ArgumentMatchers.<RowMapper<byte[]>>any(), eq(id)))
                    .thenReturn(List.of(pdf));

            assertThat(storage.load(id)).containsSame(pdf);
        }

        @Test
        void DatabaseCVStorage_loadIsEmptyWithoutARow() {
            when(jdbc.query(eq(SELECT), ArgumentMatchers.<RowMapper<byte[]>>any(), eq(id)))
                    .thenReturn(List.of());

            assertThat(storage.load(id)).isEmpty();
        }

        @Test
        @SuppressWarnings("unchecked")
        void DatabaseCVStorage_rowMapperReadsTheFirstColumn() throws SQLException {
            storage.load(id);
            ArgumentCaptor<RowMapper<byte[]>> mapper = ArgumentCaptor.forClass(RowMapper.class);
            verify(jdbc).query(eq(SELECT), mapper.capture(), eq(id));
            ResultSet rs = mock(ResultSet.class);
            when(rs.getBytes(1)).thenReturn(new byte[]{9});

            assertThat(mapper.getValue().mapRow(rs, 0)).containsExactly(9);
        }
    }

    @Nested
    class PageParamsTests {
        @Test
        void PageParams_withoutPageAndSizeIsEmpty() {
            assertThat(PageParams.of(null, null)).isEmpty();
        }

        @Test
        void PageParams_fillsInDefaults() {
            Pageable onlyPage = PageParams.of(2, null).orElseThrow();
            Pageable onlySize = PageParams.of(null, 5).orElseThrow();

            assertThat(onlyPage.getPageNumber()).isEqualTo(2);
            assertThat(onlyPage.getPageSize()).isEqualTo(20);
            assertThat(onlySize.getPageNumber()).isZero();
            assertThat(onlySize.getPageSize()).isEqualTo(5);
        }

        @ParameterizedTest
        @ValueSource(ints = {1, 50})
        void PageParams_acceptsSizeBoundaries(int size) {
            assertThat(PageParams.of(0, size).orElseThrow().getPageSize()).isEqualTo(size);
        }

        @ParameterizedTest
        @ValueSource(ints = {-1, 0, 51})
        void PageParams_rejectsSizeOutOfRange(int size) {
            assertThatThrownBy(() -> PageParams.of(0, size))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessage("Page size must be between 1 and 50")
                    .satisfies(e -> assertThat(((BadRequestException) e).getFields())
                            .containsExactly(Map.entry("size", "Must be between 1 and 50")));
        }

        @Test
        void PageParams_rejectsANegativePage() {
            assertThatThrownBy(() -> PageParams.of(-1, 10))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessage("Page must be 0 or more")
                    .satisfies(e -> assertThat(((BadRequestException) e).getFields())
                            .containsExactly(Map.entry("page", "Must be 0 or more")));
        }
    }
}
