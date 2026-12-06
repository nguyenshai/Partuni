package com.partuni.auth;

import com.partuni.common.security.CurrentUser;
import com.partuni.profile.StudentProfile;
import com.partuni.profile.StudentProfileRepository;
import com.partuni.support.PostgresIT;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Import(AuthControllerIT.ProbeController.class)
class AuthControllerIT extends PostgresIT {

    /** Stand-ins for protected endpoints that later tasks add under the same prefixes. */
    @RestController
    static class ProbeController {
        @GetMapping("/recruiter/__probe")
        Map<String, String> recruiter(@AuthenticationPrincipal CurrentUser user) {
            return Map.of("accountId", user.accountId().toString());
        }

        @GetMapping("/jobs/__probe")
        Map<String, String> student(@AuthenticationPrincipal CurrentUser user) {
            return Map.of("accountId", user.accountId().toString());
        }
    }

    @Autowired
    AccountRepository accounts;
    @Autowired
    StudentProfileRepository profiles;
    @Value("${partuni.jwt.secret}")
    String secret;

    private org.springframework.test.web.servlet.ResultActions postRegister(String body) throws Exception {
        return mvc.perform(post("/auth/register").contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private org.springframework.test.web.servlet.ResultActions postLogin(String body) throws Exception {
        return mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON).content(body));
    }

    // --- UC01 register ---

    @Test
    void registerStudent201AndCreatesProfile() throws Exception {
        String email = uniqueEmail("an");
        postRegister(json("fullName", "Nguyen Van An", "email", email, "password", PASSWORD, "role", "STUDENT"))
                .andExpect(status().isCreated());

        Account account = accounts.findByEmail(email).orElseThrow();
        assertThat(account.getRole()).isEqualTo(Role.STUDENT);
        assertThat(account.getState()).isEqualTo(AccountState.ACTIVE);
        StudentProfile profile = profiles.findById(account.getId()).orElseThrow();
        assertThat(profile.getFullName()).isEqualTo("Nguyen Van An");
        assertThat(profile.getContactEmail()).isEqualTo(email);
    }

    @Test
    void registerRecruiter201NoProfile() throws Exception {
        String email = uniqueEmail("binh");
        postRegister(json("fullName", "Tran Thi Binh", "email", email, "password", PASSWORD, "role", "RECRUITER"))
                .andExpect(status().isCreated());

        Account account = accounts.findByEmail(email).orElseThrow();
        assertThat(account.getRole()).isEqualTo(Role.RECRUITER);
        assertThat(profiles.findById(account.getId())).isEmpty();
    }

    @Test
    void emailIsStoredTrimmedAndLowercase() throws Exception {
        String email = uniqueEmail("case");
        postRegister(json("fullName", "Case", "email", "  " + email.toUpperCase() + " ", "password", PASSWORD, "role", "STUDENT"))
                .andExpect(status().isCreated());

        assertThat(accounts.findByEmail(email)).isPresent();
    }

    @Test
    void duplicateEmail409IgnoringCase() throws Exception {
        String email = uniqueEmail("dup");
        register("First", email, PASSWORD, "STUDENT");

        postRegister(json("fullName", "Second", "email", email.toUpperCase(), "password", PASSWORD, "role", "RECRUITER"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").isNotEmpty())
                .andExpect(jsonPath("$.fields").doesNotExist());
    }

    @Test
    void missingName400WithFields() throws Exception {
        postRegister(json("fullName", "", "email", uniqueEmail("noname"), "password", PASSWORD, "role", "STUDENT"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.fullName").isNotEmpty());
    }

    @Test
    void badEmail400() throws Exception {
        for (String bad : new String[]{"an.nguyen@", "an.nguyen.pu.test", "an@pu", ""}) {
            postRegister(json("fullName", "An", "email", bad, "password", PASSWORD, "role", "STUDENT"))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.fields.email").isNotEmpty());
        }
    }

    @Test
    void passwordOutside8To72Is400() throws Exception {
        for (String bad : new String[]{"a".repeat(7), "a".repeat(73)}) {
            postRegister(json("fullName", "An", "email", uniqueEmail("pw"), "password", bad, "role", "STUDENT"))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.fields.password").isNotEmpty());
        }
    }

    @Test
    void whitespaceOnlyPassword400() throws Exception {
        postRegister(json("fullName", "An", "email", uniqueEmail("blankpw"), "password", "        ", "role", "STUDENT"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.password").isNotEmpty());
    }

    @Test
    void passwordOf8And72CharsIs201() throws Exception {
        for (String ok : new String[]{"a".repeat(8), "a".repeat(72)}) {
            postRegister(json("fullName", "An", "email", uniqueEmail("pwok"), "password", ok, "role", "STUDENT"))
                    .andExpect(status().isCreated());
        }
    }

    @Test
    void administratorRoleCannotRegister400() throws Exception {
        postRegister(json("fullName", "Admin", "email", uniqueEmail("adm"), "password", PASSWORD, "role", "ADMINISTRATOR"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.role").isNotEmpty());
    }

    @Test
    void missingRole400() throws Exception {
        postRegister(json("fullName", "An", "email", uniqueEmail("norole"), "password", PASSWORD))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.role").isNotEmpty());
    }

    // --- UC02 login ---

    @Test
    void loginReturnsTokenRoleUserId() throws Exception {
        String email = uniqueEmail("login");
        register("Login", email, PASSWORD, "RECRUITER");
        Account account = accounts.findByEmail(email).orElseThrow();

        postLogin(json("email", email.toUpperCase(), "password", PASSWORD))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.role").value("RECRUITER"))
                .andExpect(jsonPath("$.userId").value(account.getId().toString()));
    }

    @Test
    void wrongPassword401() throws Exception {
        String email = uniqueEmail("wrongpw");
        register("W", email, PASSWORD, "STUDENT");

        postLogin(json("email", email, "password", "Wrong@123"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").isNotEmpty());
    }

    @Test
    void unknownEmail401() throws Exception {
        postLogin(json("email", uniqueEmail("ghost"), "password", PASSWORD))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void malformedOrMissingCredentials400() throws Exception {
        postLogin(json("email", "not-an-email", "password", PASSWORD))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.email").isNotEmpty());
        postLogin(json("email", uniqueEmail("x"), "password", ""))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.password").isNotEmpty());
    }

    @Test
    void suspendedLogin403() throws Exception {
        String email = uniqueEmail("susp");
        register("S", email, PASSWORD, "STUDENT");
        suspend(email);

        postLogin(json("email", email, "password", PASSWORD))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").isNotEmpty());
    }

    @Test
    void suspendedWithWrongPasswordStill401() throws Exception {
        String email = uniqueEmail("susp2");
        register("S", email, PASSWORD, "STUDENT");
        suspend(email);

        postLogin(json("email", email, "password", "Wrong@123"))
                .andExpect(status().isUnauthorized());
    }

    // --- token handling on protected endpoints ---

    @Test
    void validTokenReachesProtectedEndpoint() throws Exception {
        String email = uniqueEmail("rec");
        register("R", email, PASSWORD, "RECRUITER");
        String token = login(email, PASSWORD);

        mvc.perform(get("/recruiter/__probe").header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accountId").value(accounts.findByEmail(email).orElseThrow().getId().toString()));
    }

    @Test
    void noToken401Json() throws Exception {
        mvc.perform(get("/recruiter/__probe"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").isNotEmpty());
    }

    @Test
    void garbageToken401() throws Exception {
        mvc.perform(get("/jobs/__probe").header("Authorization", "Bearer garbage"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void expiredToken401() throws Exception {
        String email = uniqueEmail("exp");
        register("E", email, PASSWORD, "STUDENT");
        Account account = accounts.findByEmail(email).orElseThrow();
        Instant issuedLongAgo = Instant.now().minus(Duration.ofHours(25));
        String expired = new JwtService(secret, Duration.ofHours(24), Clock.fixed(issuedLongAgo, ZoneOffset.UTC)).issue(account);

        mvc.perform(get("/jobs/__probe").header("Authorization", bearer(expired)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void studentOnRecruiterEndpoint403() throws Exception {
        String token = newToken("STUDENT");

        mvc.perform(get("/recruiter/__probe").header("Authorization", bearer(token)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").isNotEmpty());
    }

    @Test
    void recruiterOnStudentEndpoint403() throws Exception {
        String token = newToken("RECRUITER");

        mvc.perform(get("/jobs/__probe").header("Authorization", bearer(token)))
                .andExpect(status().isForbidden());
    }

    @Test
    void suspendedAfterTokenIssued401() throws Exception {
        String email = uniqueEmail("later");
        register("L", email, PASSWORD, "STUDENT");
        String token = login(email, PASSWORD);
        suspend(email);

        mvc.perform(get("/jobs/__probe").header("Authorization", bearer(token)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void healthNeedsNoTokenButUnknownRoutesDo() throws Exception {
        mvc.perform(get("/health")).andExpect(status().isOk());
        // api.md v1.2 security rules: an unlisted path is never public.
        mvc.perform(get("/no-such-route")).andExpect(status().isUnauthorized());
    }

    private void suspend(String email) {
        Account account = accounts.findByEmail(email).orElseThrow();
        account.suspend();
        accounts.save(account);
    }
}
