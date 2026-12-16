package com.fitzone.access;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;

import org.junit.jupiter.api.Test;

class AccessTokensTest {

    private static final Instant NOW = Instant.parse("2026-12-15T10:00:00Z");
    private static final String PASSWORD = "correct horse battery";

    private static AccessTokens at(Instant now, String password) {
        return new AccessTokens(password, Clock.fixed(now, ZoneOffset.UTC));
    }

    @Test
    void noPasswordMeansNothingIsRequiredAndNothingUnlocks() {
        AccessTokens tokens = at(NOW, "  ");
        assertThat(tokens.required()).isFalse();
        assertThat(tokens.passwordMatches("")).isFalse();
        assertThat(tokens.isValid("v1.1.x")).isFalse();
    }

    @Test
    void onlyTheExactPasswordMatches() {
        AccessTokens tokens = at(NOW, PASSWORD);
        assertThat(tokens.passwordMatches(PASSWORD)).isTrue();
        assertThat(tokens.passwordMatches("Correct horse battery")).isFalse();
        assertThat(tokens.passwordMatches(PASSWORD + " ")).isFalse();
        assertThat(tokens.passwordMatches(null)).isFalse();
    }

    @Test
    void issuedTokensAreValidFor30Days() {
        AccessTokens.Token token = at(NOW, PASSWORD).issue();
        assertThat(token.expiresAt()).isEqualTo(NOW.plus(Duration.ofDays(30)));
        assertThat(at(NOW.plus(Duration.ofDays(29)), PASSWORD).isValid(token.token())).isTrue();
        assertThat(at(NOW.plus(Duration.ofDays(30)), PASSWORD).isValid(token.token())).isFalse();
    }

    @Test
    void tamperedOrForeignTokensAreRejected() {
        String token = at(NOW, PASSWORD).issue().token();
        String[] parts = token.split("\\.");
        String longerExpiry = parts[0] + "." + (Long.parseLong(parts[1]) + 86_400) + "." + parts[2];
        AccessTokens tokens = at(NOW, PASSWORD);
        assertThat(tokens.isValid(longerExpiry)).isFalse();
        assertThat(tokens.isValid(token + "x")).isFalse();
        assertThat(tokens.isValid("garbage")).isFalse();
        assertThat(tokens.isValid("v1.notanumber.sig")).isFalse();
        // changing the password logs every device out
        assertThat(at(NOW, "a new password!").isValid(token)).isFalse();
    }

    @Test
    void bearerHeaderParsing() {
        assertThat(AccessTokens.fromHeader("Bearer abc")).isEqualTo("abc");
        assertThat(AccessTokens.fromHeader("bearer abc ")).isEqualTo("abc");
        assertThat(AccessTokens.fromHeader("Basic abc")).isNull();
        assertThat(AccessTokens.fromHeader(null)).isNull();
    }

    @Test
    void limiterBlocksAfterTooManyFailuresPerAddressAndForgetsOldOnes() {
        Instant[] now = { NOW };
        Clock clock = new Clock() {
            @Override public ZoneOffset getZone() { return ZoneOffset.UTC; }
            @Override public Clock withZone(java.time.ZoneId zone) { return this; }
            @Override public Instant instant() { return now[0]; }
        };
        UnlockAttemptLimiter limiter = new UnlockAttemptLimiter(3, Duration.ofMinutes(15), clock);
        for (int i = 0; i < 3; i++) {
            assertThat(limiter.isBlocked("1.2.3.4")).isFalse();
            limiter.recordFailure("1.2.3.4");
        }
        assertThat(limiter.isBlocked("1.2.3.4")).isTrue();
        assertThat(limiter.isBlocked("5.6.7.8")).isFalse(); // other addresses are unaffected
        now[0] = NOW.plus(Duration.ofMinutes(16));
        assertThat(limiter.isBlocked("1.2.3.4")).isFalse();
        limiter.recordFailure("1.2.3.4");
        limiter.reset("1.2.3.4");
        assertThat(limiter.isBlocked("1.2.3.4")).isFalse();
    }
}
