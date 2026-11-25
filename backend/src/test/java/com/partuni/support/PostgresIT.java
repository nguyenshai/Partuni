package com.partuni.support;

import com.jayway.jsonpath.JsonPath;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Base class for integration tests: full context, real PostgreSQL (Testcontainers), MockMvc. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@ActiveProfiles("test")
public abstract class PostgresIT {

    public static final String PASSWORD = "Valid@123";

    @Autowired
    protected MockMvc mvc;

    /** A unique email so tests sharing one database never collide. */
    protected static String uniqueEmail(String prefix) {
        return prefix + "." + UUID.randomUUID().toString().substring(0, 8) + "@pu.test";
    }

    protected void register(String fullName, String email, String password, String role) throws Exception {
        mvc.perform(post("/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(json("fullName", fullName, "email", email, "password", password, "role", role)))
                .andExpect(status().isCreated());
    }

    protected String login(String email, String password) throws Exception {
        String body = mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json("email", email, "password", password)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.token");
    }

    /** Registers a new account with the given role and returns a bearer token for it. */
    protected String newToken(String role) throws Exception {
        String email = uniqueEmail(role.toLowerCase());
        register("Test " + role, email, PASSWORD, role);
        return login(email, PASSWORD);
    }

    protected static String bearer(String token) {
        return "Bearer " + token;
    }

    /** Builds a flat JSON object from key/value pairs; null values become JSON null. */
    protected static String json(Object... kv) {
        StringBuilder sb = new StringBuilder("{");
        for (int i = 0; i < kv.length; i += 2) {
            if (i > 0) sb.append(',');
            sb.append('"').append(kv[i]).append("\":").append(literal(kv[i + 1]));
        }
        return sb.append('}').toString();
    }

    private static String literal(Object v) {
        if (v == null) return "null";
        if (v instanceof Number || v instanceof Boolean) return v.toString();
        if (v instanceof RawJson raw) return raw.json();
        return '"' + v.toString().replace("\\", "\\\\").replace("\"", "\\\"") + '"';
    }

    /** Embeds pre-built JSON (arrays, nested objects) inside {@link #json(Object...)}. */
    protected record RawJson(String json) {}

    protected static RawJson raw(String json) {
        return new RawJson(json);
    }
}
