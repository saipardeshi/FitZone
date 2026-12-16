package com.fitzone.config;

import java.io.IOException;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.fitzone.access.AccessTokens;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Decides which requests may use the API. Every /api request must pass these checks:
 * <ol>
 *   <li><b>Host is allowed</b> (by default only this computer: localhost, 127.0.0.1, ::1). Blocks
 *       "DNS rebinding", where a website points its own domain name at 127.0.0.1 to call the API as if
 *       it were same-origin. A hosted copy sets FITZONE_ALLOWED_HOSTS=* and relies on the password.</li>
 *   <li><b>The {@value #HEADER} header is present.</b> A browser only adds a custom header to a
 *       cross-site request after asking the server first (a CORS preflight). This server approves no
 *       other site, so image tags, forms and scripts on other websites cannot save, delete or start
 *       paid AI calls. The FitZone frontend sends the header on every call.</li>
 *   <li><b>A valid device token</b>, only when FITZONE_PASSWORD is set (see {@link AccessTokens}).</li>
 * </ol>
 * GET /api/health skips the header and token checks so you (or a hosting platform) can test the server
 * with a plain request. /api/access skips the token check: it is how a device gets one.
 */
@Component
public class ApiGuardFilter extends OncePerRequestFilter {

    public static final String HEADER = "X-FitZone";
    public static final String ANY_HOST = "*";

    private final Set<String> allowedHosts;
    private final boolean anyHost;
    private final AccessTokens tokens;

    public ApiGuardFilter(AppProperties props, AccessTokens tokens) {
        this.allowedHosts = props.allowedHosts().stream()
            .map(ApiGuardFilter::normalizeHost)
            .filter(h -> !h.isEmpty())
            .collect(Collectors.toUnmodifiableSet());
        this.anyHost = allowedHosts.contains(ANY_HOST);
        this.tokens = tokens;
        if (anyHost && !tokens.required()) {
            // Refuse to start rather than put an open API on the internet by accident.
            throw new IllegalStateException("FITZONE_ALLOWED_HOSTS=* lets any address reach the API. "
                + "Set FITZONE_PASSWORD (" + AccessTokens.MIN_PASSWORD_LENGTH + "+ characters) as well.");
        }
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !request.getRequestURI().startsWith("/api/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String path = request.getRequestURI();
        if (!anyHost && !allowedHosts.contains(normalizeHost(request.getServerName()))) {
            reject(response, HttpStatus.FORBIDDEN, "This API only answers requests addressed to this computer (localhost).");
            return;
        }
        boolean health = "/api/health".equals(path);
        if (!health && request.getHeader(HEADER) == null) {
            reject(response, HttpStatus.FORBIDDEN, "Missing the " + HEADER + " header. Open FitZone through its own web app.");
            return;
        }
        boolean unlocking = "/api/access".equals(path);
        if (tokens.required() && !health && !unlocking
                && !tokens.isValid(AccessTokens.fromHeader(request.getHeader(HttpHeaders.AUTHORIZATION)))) {
            response.setHeader(HttpHeaders.WWW_AUTHENTICATE, "Bearer");
            reject(response, HttpStatus.UNAUTHORIZED, "Enter the FitZone password to continue.");
            return;
        }
        chain.doFilter(request, response);
    }

    /** "[::1]" and "::1" are the same host; names are case-insensitive. */
    static String normalizeHost(String host) {
        if (host == null) {
            return "";
        }
        String h = host.trim().toLowerCase(Locale.ROOT);
        return h.startsWith("[") && h.endsWith("]") ? h.substring(1, h.length() - 1) : h;
    }

    /** Same problem-JSON shape as every other API error, so the frontend shows the message. */
    private static void reject(HttpServletResponse response, HttpStatus status, String detail) throws IOException {
        response.setStatus(status.value());
        response.setContentType("application/problem+json");
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write("{\"title\":\"" + status.getReasonPhrase() + "\",\"status\":" + status.value()
            + ",\"detail\":\"" + detail + "\"}");
    }
}
