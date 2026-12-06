package com.partuni.common.error;

import com.partuni.support.PostgresIT;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Import(GlobalExceptionHandlerIT.ProbeController.class)
class GlobalExceptionHandlerIT extends PostgresIT {

    /** v1.2 security rules: unlisted paths need a valid token, so the probes are called signed in. */
    private String auth;

    @org.junit.jupiter.api.BeforeEach
    void signIn() throws Exception {
        auth = bearer(newToken("STUDENT"));
    }

    enum Color { RED, BLUE }

    record ProbeBody(@NotBlank String name, Color color) {}

    @RestController
    static class ProbeController {
        @GetMapping("/test-probe/bad-request")
        void badRequest() {
            throw new BadRequestException("Invalid data", Map.of("email", "Invalid email"));
        }

        @GetMapping("/test-probe/not-found")
        void notFound() {
            throw new NotFoundException("Job not found");
        }

        @GetMapping("/test-probe/conflict")
        void conflict() {
            throw new ConflictException("Job is not a draft");
        }

        @PostMapping("/test-probe/body")
        void body(@Valid @RequestBody ProbeBody body) {
        }

        @GetMapping("/test-probe/items/{id}")
        void item(@PathVariable UUID id) {
        }

        @GetMapping("/test-probe/query")
        void query(@RequestParam Long amount) {
        }

        @GetMapping("/test-probe/header")
        void header(@RequestHeader("X-Device") String device) {
        }

        @GetMapping("/test-probe/multipart")
        void multipart() {
            throw new org.springframework.web.multipart.MultipartException("Malformed multipart body");
        }
    }

    @Test
    void missingRequiredHeaderIs400NotServerError() throws Exception {
        mvc.perform(get("/test-probe/header").header("Authorization", auth))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").isNotEmpty());
    }

    @Test
    void malformedMultipartIs400NotServerError() throws Exception {
        mvc.perform(get("/test-probe/multipart").header("Authorization", auth))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").isNotEmpty());
    }

    @Test
    void badRequestHasMessageAndFields() throws Exception {
        mvc.perform(get("/test-probe/bad-request").header("Authorization", auth))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Invalid data"))
                .andExpect(jsonPath("$.fields.email").value("Invalid email"));
    }

    @Test
    void notFoundHasMessageAndNoFields() throws Exception {
        mvc.perform(get("/test-probe/not-found").header("Authorization", auth))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Job not found"))
                .andExpect(jsonPath("$.fields").doesNotExist());
    }

    @Test
    void conflictIs409() throws Exception {
        mvc.perform(get("/test-probe/conflict").header("Authorization", auth))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Job is not a draft"));
    }

    @Test
    void beanValidationFailureListsFields() throws Exception {
        mvc.perform(post("/test-probe/body").header("Authorization", auth).contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").isNotEmpty())
                .andExpect(jsonPath("$.fields.name").isNotEmpty());
    }

    @Test
    void malformedJsonIs400() throws Exception {
        mvc.perform(post("/test-probe/body").header("Authorization", auth).contentType(MediaType.APPLICATION_JSON).content("{not json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").isNotEmpty());
    }

    @Test
    void unknownEnumValueIs400() throws Exception {
        mvc.perform(post("/test-probe/body").header("Authorization", auth).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"a\",\"color\":\"GREEN\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").isNotEmpty());
    }

    @Test
    void nonUuidPathIdIs404() throws Exception {
        mvc.perform(get("/test-probe/items/not-a-uuid").header("Authorization", auth))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").isNotEmpty());
    }

    @Test
    void badQueryParamTypeIs400() throws Exception {
        mvc.perform(get("/test-probe/query").header("Authorization", auth).param("amount", "abc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.amount").isNotEmpty());
    }

    @Test
    void unknownRouteIs404Json() throws Exception {
        mvc.perform(get("/no-such-route").header("Authorization", auth))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").isNotEmpty());
    }

    /** api.md v1.2 security rules: an unlisted path is never public, so no token means 401 first. */
    @Test
    void unknownRouteWithoutTokenIs401() throws Exception {
        mvc.perform(get("/no-such-route"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").isNotEmpty());
    }
}
