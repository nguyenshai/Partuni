package com.partuni.common.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;
import java.time.Duration;

/**
 * One server clock for every deadline and timestamp, replaceable in tests. It ticks in
 * microseconds, the precision PostgreSQL stores, so a timestamp returned right after a write
 * equals the one returned by later reads.
 */
@Configuration
public class TimeConfig {

    @Bean
    Clock clock() {
        return Clock.tick(Clock.systemUTC(), Duration.ofNanos(1_000));
    }
}
