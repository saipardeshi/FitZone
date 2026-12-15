package com.fitzone.config;

import java.io.IOException;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Keeps other websites away from the API now that there is no login.
 *
 * <p>The server listens on 127.0.0.1, but a web page open in your browser can still try to reach it.
 * Every /api request must pass two checks:
 * <ol>
 *   <li><b>Host is this computer</b> (localhost, 127.0.0.1, ::1). Blocks "DNS rebinding", where a
 *       website points its own domain name at 127.0.0.1 to call the API as if it were same-origin.</li>
 *   <li><b>The {@value #HEADER} header is present.</b> A browser only adds a custom header to a
 *       cross-site request after asking the server first (a CORS preflight). This server approves no
 *       other site, so image tags, forms and scripts on other websites cannot save, delete or start
 *       paid AI calls. The FitZone frontend sends the header on every call.</li>
 * </ol>
 * GET /api/health is exempt from the header check so you can test the server with a plain browser tab.
 */
@Component
public class ApiGuardFilter extends OncePerRequestFilter {

    public static final String HEADER = "X-FitZone";

    private final Set<String> allowedHosts;

    public ApiGuardFilter(AppProperties props) {
        this.allowedHosts = props.allowedHosts().stream()
            .map(ApiGuardFilter::normalizeHost)
            .collect(Collectors.toUnmodifiableSet());
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !request.getRequestURI().startsWith("/api/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if (!allowedHosts.contains(normalizeHost(request.getServerName()))) {
            reject(response, "This API only answers requests addressed to this computer (localhost).");
            return;
        }
        boolean health = "/api/health".equals(request.getRequestURI());
        if (!health && request.getHeader(HEADER) == null) {
            reject(response, "Missing the " + HEADER + " header. Open FitZone through its own web app.");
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
    private static void reject(HttpServletResponse response, String detail) throws IOException {
        response.setStatus(HttpStatus.FORBIDDEN.value());
        response.setContentType("application/problem+json");
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write("{\"title\":\"Forbidden\",\"status\":403,\"detail\":\"" + detail + "\"}");
    }
}
