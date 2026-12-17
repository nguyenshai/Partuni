package com.partuni.support;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.autoconfigure.jdbc.JdbcConnectionDetails;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import java.io.IOException;

/** Opt-in real PostgreSQL for development environments without Docker. Never uses a shared database. */
@TestConfiguration(proxyBeanMethods = false)
@ConditionalOnProperty(name = "partuni.test.database", havingValue = "embedded")
public class EmbeddedPostgresConfiguration {
    @Bean(destroyMethod = "close")
    EmbeddedPostgres embeddedPostgres() throws IOException {
        return EmbeddedPostgres.builder()
                .setServerConfig("unix_socket_directories", "")
                .start();
    }

    @Bean
    JdbcConnectionDetails embeddedConnectionDetails(EmbeddedPostgres postgres) {
        return new JdbcConnectionDetails() {
            public String getJdbcUrl() { return postgres.getJdbcUrl("postgres", "postgres"); }
            public String getUsername() { return "postgres"; }
            public String getPassword() { return "postgres"; }
        };
    }
}
