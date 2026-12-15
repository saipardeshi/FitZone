package com.fitzone.config;

import java.time.Clock;
import java.time.ZoneId;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * "Today" depends on where the user lives, not where the server runs.
 * Every service asks this clock for the current date.
 */
@Configuration
public class TimeConfig {

    @Bean
    public Clock clock(AppProperties props) {
        String zone = props.zone() == null || props.zone().isBlank() ? "Asia/Kolkata" : props.zone();
        return Clock.system(ZoneId.of(zone));
    }
}
