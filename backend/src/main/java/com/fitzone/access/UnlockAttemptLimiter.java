package com.fitzone.access;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.Map;

/**
 * Slows down password guessing: after {@code maxFailures} wrong passwords from one address within
 * {@code window}, that address must wait. Lives in memory and resets on restart.
 * Devices that already have a token are never affected.
 */
class UnlockAttemptLimiter {

    /** Upper bound on tracked addresses, so a flood of addresses cannot grow memory without limit. */
    private static final int MAX_TRACKED = 10_000;

    private final int maxFailures;
    private final Duration window;
    private final Clock clock;
    private final Map<String, Deque<Instant>> failures = new HashMap<>();

    UnlockAttemptLimiter(int maxFailures, Duration window, Clock clock) {
        this.maxFailures = maxFailures;
        this.window = window;
        this.clock = clock;
    }

    synchronized boolean isBlocked(String address) {
        Deque<Instant> list = failures.get(address);
        if (list == null) {
            return false;
        }
        prune(list);
        if (list.isEmpty()) {
            failures.remove(address);
            return false;
        }
        return list.size() >= maxFailures;
    }

    synchronized void recordFailure(String address) {
        if (failures.size() >= MAX_TRACKED && !failures.containsKey(address)) {
            failures.values().forEach(this::prune);
            failures.values().removeIf(Deque::isEmpty);
            if (failures.size() >= MAX_TRACKED) {
                return; // still full of recent failures: skip tracking this one rather than grow
            }
        }
        failures.computeIfAbsent(address, a -> new ArrayDeque<>()).addLast(clock.instant());
    }

    synchronized void reset(String address) {
        failures.remove(address);
    }

    private void prune(Deque<Instant> list) {
        Instant cutoff = clock.instant().minus(window);
        while (!list.isEmpty() && list.peekFirst().isBefore(cutoff)) {
            list.removeFirst();
        }
    }
}
