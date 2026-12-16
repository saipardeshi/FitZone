package com.fitzone.config;

import java.util.List;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Typed view of every {@code fitzone.*} setting in application.properties.
 * The Claude API key and the app password come from environment variables.
 *
 * @param zone         time zone that decides what "today" is
 * @param allowedHosts host names the API answers to; "*" means any (only allowed with a password)
 * @param password     FITZONE_PASSWORD; blank = no password screen (fine on your own computer),
 *                     set it whenever FitZone is reachable from the internet
 * @param ai           Claude settings
 */
@ConfigurationProperties(prefix = "fitzone")
public record AppProperties(String zone, List<String> allowedHosts, String password, Ai ai) {

    public boolean passwordRequired() {
        return password != null && !password.isBlank();
    }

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
