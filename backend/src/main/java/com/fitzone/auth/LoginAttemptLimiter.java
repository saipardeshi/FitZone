package com.fitzone.auth;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;

/**
 * Blocks logins after too many failures in a short window.
 * One user means one counter; it lives in memory and resets on restart.
 */
class LoginAttemptLimiter {

    private final int maxFailures;
    private final Duration window;
    private final Deque<Instant> failures = new ArrayDeque<>();

    LoginAttemptLimiter(int maxFailures, Duration window) {
        this.maxFailures = maxFailures;
        this.window = window;
    }

    synchronized boolean isBlocked() {
        prune();
        return failures.size() >= maxFailures;
    }

    synchronized void recordFailure() {
        failures.addLast(Instant.now());
    }

    synchronized void reset() {
        failures.clear();
    }

    private void prune() {
        Instant cutoff = Instant.now().minus(window);
        while (!failures.isEmpty() && failures.peekFirst().isBefore(cutoff)) {
            failures.removeFirst();
        }
    }
}
