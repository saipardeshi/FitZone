package com.fitzone;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

/**
 * FitZone backend entry point.
 *
 * <p>A single-user REST API for tracking meals, workouts, gym expenses and body weight,
 * with AI features (meal parsing, coach chat, weekly insights, workout suggestions)
 * powered by Claude. All AI calls happen here on the server; the browser never sees the API key.
 */
@SpringBootApplication
@ConfigurationPropertiesScan
public class FitZoneApplication {

    public static void main(String[] args) {
        SpringApplication.run(FitZoneApplication.class, args);
    }
}
