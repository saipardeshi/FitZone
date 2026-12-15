package com.fitzone.config;

import java.util.List;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Typed view of every {@code fitzone.*} setting in application.properties.
 * The Claude API key comes from an environment variable.
 */
@ConfigurationProperties(prefix = "fitzone")
public record AppProperties(String zone, List<String> allowedHosts, Ai ai) {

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
}
