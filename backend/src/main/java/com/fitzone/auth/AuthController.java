package com.fitzone.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Clock;
import java.time.Instant;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fitzone.common.ApiException;
import com.fitzone.config.AppProperties;

import jakarta.annotation.PostConstruct;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Single-user login. The username and password come from configuration
 * (FITZONE_USERNAME / FITZONE_PASSWORD); a successful login returns a signed JWT.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final Logger log = LoggerFactory.getLogger(AuthController.class);

    public record LoginRequest(@NotBlank @Size(max = 100) String username, @NotBlank @Size(max = 200) String password) {}

    public record LoginResponse(String token, Instant expiresAt, String username) {}

    private final AppProperties props;
    private final JwtEncoder jwtEncoder;
    private final Clock clock;
    private final LoginAttemptLimiter limiter = new LoginAttemptLimiter(5, java.time.Duration.ofMinutes(5));

    public AuthController(AppProperties props, JwtEncoder jwtEncoder, Clock clock) {
        this.props = props;
        this.jwtEncoder = jwtEncoder;
        this.clock = clock;
    }

    @PostConstruct
    void warnOnDefaults() {
        if ("fitzone123".equals(props.auth().password())) {
            log.warn("Using the default password. Set FITZONE_PASSWORD before deploying anywhere public.");
        }
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest req) {
        if (limiter.isBlocked()) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Too many failed attempts. Try again in a few minutes.");
        }
        boolean ok = constantTimeEquals(req.username(), props.auth().username())
            & constantTimeEquals(req.password(), props.auth().password());
        if (!ok) {
            limiter.recordFailure();
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Wrong username or password");
        }
        limiter.reset();

        Instant now = clock.instant();
        Instant expires = now.plus(props.auth().tokenTtl());
        JwtClaimsSet claims = JwtClaimsSet.builder()
            .issuer("fitzone")
            .subject(props.auth().username())
            .issuedAt(now)
            .expiresAt(expires)
            .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        String token = jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
        return new LoginResponse(token, expires, props.auth().username());
    }

    /** Lets the frontend check that a stored token is still valid. */
    @GetMapping("/me")
    public Map<String, Object> me(@AuthenticationPrincipal Jwt jwt) {
        return Map.of("username", jwt.getSubject(), "expiresAt", jwt.getExpiresAt());
    }

    private static boolean constantTimeEquals(String a, String b) {
        if (a == null || b == null) {
            return false;
        }
        return MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8), b.getBytes(StandardCharsets.UTF_8));
    }
}
