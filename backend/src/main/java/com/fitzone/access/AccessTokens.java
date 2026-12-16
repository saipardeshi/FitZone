package com.fitzone.access;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import com.fitzone.config.AppProperties;

/**
 * The optional app password (FITZONE_PASSWORD) and the device tokens it unlocks.
 *
 * <p>When no password is set (running on your own computer) nothing here is used. When one is set, the
 * frontend trades the password for a token once per device and sends it as {@code Authorization: Bearer}.
 * A token is {@code v1.<expiry>.<signature>}: an HMAC-SHA256 over the expiry time, keyed with a hash of the
 * password. Nothing is stored on the server, and changing the password logs every device out.
 */
@Component
public class AccessTokens {

    public static final Duration LIFETIME = Duration.ofDays(30);
    public static final int MIN_PASSWORD_LENGTH = 8;
    private static final String VERSION = "v1";

    private final String password;
    private final byte[] passwordHash;
    private final SecretKeySpec key;
    private final Clock clock;

    @Autowired
    public AccessTokens(AppProperties props) {
        this(props.password(), Clock.systemUTC());
    }

    AccessTokens(String password, Clock clock) {
        this.password = password == null || password.isBlank() ? null : password;
        this.clock = clock;
        if (this.password != null && this.password.length() < MIN_PASSWORD_LENGTH) {
            throw new IllegalStateException(
                "FITZONE_PASSWORD is too short: use at least " + MIN_PASSWORD_LENGTH + " characters.");
        }
        this.passwordHash = this.password == null ? null : sha256("fitzone-password:" + this.password);
        this.key = this.password == null ? null
            : new SecretKeySpec(sha256("fitzone-token-key-v1:" + this.password), "HmacSHA256");
    }

    /** True when FITZONE_PASSWORD is set, so the API needs a token. */
    public boolean required() {
        return password != null;
    }

    /** Compares hashes in constant time, so response timing reveals nothing about the password. */
    public boolean passwordMatches(String candidate) {
        if (!required() || candidate == null) {
            return false;
        }
        return MessageDigest.isEqual(passwordHash, sha256("fitzone-password:" + candidate));
    }

    public Token issue() {
        Instant expires = clock.instant().plus(LIFETIME);
        String payload = VERSION + "." + expires.getEpochSecond();
        return new Token(payload + "." + sign(payload), expires);
    }

    /** True for a token this password signed that has not expired yet. */
    public boolean isValid(String token) {
        if (!required() || token == null) {
            return false;
        }
        String[] parts = token.split("\\.");
        if (parts.length != 3 || !VERSION.equals(parts[0])) {
            return false;
        }
        long expires;
        try {
            expires = Long.parseLong(parts[1]);
        } catch (NumberFormatException e) {
            return false;
        }
        byte[] expected = sign(parts[0] + "." + parts[1]).getBytes(StandardCharsets.US_ASCII);
        boolean signatureOk = MessageDigest.isEqual(expected, parts[2].getBytes(StandardCharsets.US_ASCII));
        return signatureOk && clock.instant().getEpochSecond() < expires;
    }

    /** The token from an "Authorization: Bearer ..." header, or null. */
    public static String fromHeader(String authorization) {
        if (authorization == null || !authorization.regionMatches(true, 0, "Bearer ", 0, 7)) {
            return null;
        }
        return authorization.substring(7).trim();
    }

    public record Token(String token, Instant expiresAt) {}

    private String sign(String payload) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(key);
            byte[] sig = mac.doFinal(payload.getBytes(StandardCharsets.US_ASCII));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(sig);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("HmacSHA256 unavailable", e);
        }
    }

    private static byte[] sha256(String text) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }
}
