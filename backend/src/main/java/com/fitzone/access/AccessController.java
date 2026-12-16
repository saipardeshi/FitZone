package com.fitzone.access;

import java.time.Clock;
import java.time.Duration;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fitzone.common.ApiException;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * The password screen's API. Both endpoints work without a token (see ApiGuardFilter).
 * <ul>
 *   <li>GET /api/access: is a password needed, and does this device already have a valid token?</li>
 *   <li>POST /api/access {password}: trades the right password for a 30-day device token.</li>
 * </ul>
 */
@RestController
@RequestMapping("/api/access")
public class AccessController {

    private static final Logger log = LoggerFactory.getLogger(AccessController.class);
    static final int MAX_FAILURES = 8;
    static final Duration WINDOW = Duration.ofMinutes(15);

    private final AccessTokens tokens;
    private final UnlockAttemptLimiter limiter = new UnlockAttemptLimiter(MAX_FAILURES, WINDOW, Clock.systemUTC());

    public AccessController(AccessTokens tokens) {
        this.tokens = tokens;
    }

    public record AccessStatus(boolean required, boolean granted) {}

    public record UnlockRequest(@NotNull @Size(max = 200) String password) {}

    @GetMapping
    public AccessStatus status(@RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        boolean required = tokens.required();
        return new AccessStatus(required, !required || tokens.isValid(AccessTokens.fromHeader(authorization)));
    }

    @PostMapping
    public AccessTokens.Token unlock(@Valid @RequestBody UnlockRequest body, HttpServletRequest request) {
        if (!tokens.required()) {
            throw ApiException.badRequest("FitZone has no password set, so there is nothing to unlock.");
        }
        String address = request.getRemoteAddr();
        if (limiter.isBlocked(address)) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,
                "Too many wrong passwords. Wait " + WINDOW.toMinutes() + " minutes and try again.");
        }
        if (!tokens.passwordMatches(body.password())) {
            limiter.recordFailure(address);
            log.info("Wrong FitZone password from {}", address);
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Wrong password.");
        }
        limiter.reset(address);
        return tokens.issue();
    }
}
