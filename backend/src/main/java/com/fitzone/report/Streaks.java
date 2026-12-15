package com.fitzone.report;

import java.time.LocalDate;
import java.util.NavigableSet;

/**
 * Logging streaks: consecutive days with at least one meal or workout logged.
 */
public final class Streaks {

    public record Streak(int current, int best) {}

    private Streaks() {}

    /**
     * @param activeDays days with something logged
     * @param today      the user's today; a streak is still "current" if the last active day was yesterday
     */
    public static Streak compute(NavigableSet<LocalDate> activeDays, LocalDate today) {
        int current = 0;
        LocalDate cursor = activeDays.contains(today) ? today : today.minusDays(1);
        while (activeDays.contains(cursor)) {
            current++;
            cursor = cursor.minusDays(1);
        }

        int best = 0;
        int run = 0;
        LocalDate previous = null;
        for (LocalDate d : activeDays) {
            run = (previous != null && previous.plusDays(1).equals(d)) ? run + 1 : 1;
            best = Math.max(best, run);
            previous = d;
        }
        return new Streak(current, Math.max(best, current));
    }
}
