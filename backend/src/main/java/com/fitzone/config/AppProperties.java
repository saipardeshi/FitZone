package com.fitzone.config;

import java.time.Duration;
import java.util.List;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Typed view of every {@code fitzone.*} setting in application.properties.
 * Secrets (password, JWT secret, Claude API key) come from environment variables.
 */
@ConfigurationProperties(prefix = "fitzone")
public record AppProperties(String zone, Auth auth, Ai ai, Cors cors) {

    /** Single-user login. */
    public record Auth(String username, String password, String jwtSecret, Duration tokenTtl) {}

    /**
     * Claude settings.
     *
     * @param apiKey          ANTHROPIC_API_KEY; when blank the SDK falls back to `ant auth login` credentials
     * @param model           model id, e.g. claude-opus-5-5
     * @param effort          low | medium | high | xhigh | max (thinking depth / token spend)
     * @param maxTokens       hard cap on each response
     * @param refusalFallback retry a refused request on a fallback model (server-side, beta)
     */
    public record Ai(String apiKey, String model, String effort, long maxTokens, boolean refusalFallback) {}

    /** Origins allowed to call the API from a browser (the Vite dev server, your deployed frontend). */
    public record Cors(List<String> allowedOrigins) {}
}
