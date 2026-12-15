package com.fitzone.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Web settings.
 *
 * <p>There is no login: FitZone is a single-user app meant to run on your own computer.
 * The server listens on 127.0.0.1 by default (server.address in application.properties),
 * so other devices on the network cannot reach the API directly.
 *
 * <p>CORS only matters when the frontend is served from a different origin than the API.
 * In development the Vite proxy makes them the same origin, so this is a fallback.
 */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    private final AppProperties props;

    public WebConfig(AppProperties props) {
        this.props = props;
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
            .allowedOrigins(props.cors().allowedOrigins().toArray(String[]::new))
            .allowedMethods("*")
            .allowedHeaders("*")
            .exposedHeaders("Content-Disposition") // so the browser can read CSV file names
            .maxAge(3600);
    }
}
