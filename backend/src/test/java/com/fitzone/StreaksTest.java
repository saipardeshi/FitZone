package com.fitzone;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.TreeSet;

import org.junit.jupiter.api.Test;

import com.fitzone.report.Streaks;

class StreaksTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 15);

    private static TreeSet<LocalDate> days(int... daysAgo) {
        TreeSet<LocalDate> set = new TreeSet<>();
        for (int d : daysAgo) set.add(TODAY.minusDays(d));
        return set;
    }

    @Test
    void countsBackFromToday() {
        assertThat(Streaks.compute(days(0, 1, 2), TODAY)).isEqualTo(new Streaks.Streak(3, 3));
    }

    @Test
    void streakSurvivesUntilEndOfToday() {
        // Logged yesterday and the day before but not yet today: streak is still 2.
        assertThat(Streaks.compute(days(1, 2), TODAY).current()).isEqualTo(2);
    }

    @Test
    void gapBreaksCurrentButBestIsRemembered() {
        Streaks.Streak s = Streaks.compute(days(0, 5, 6, 7, 8), TODAY);
        assertThat(s.current()).isEqualTo(1);
        assertThat(s.best()).isEqualTo(4);
    }

    @Test
    void emptyHistory() {
        assertThat(Streaks.compute(new TreeSet<>(), TODAY)).isEqualTo(new Streaks.Streak(0, 0));
    }
}
