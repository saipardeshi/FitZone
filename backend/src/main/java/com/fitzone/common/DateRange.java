package com.fitzone.common;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

/**
 * An inclusive range of calendar days, used by list endpoints, reports and CSV export.
 */
public record DateRange(LocalDate from, LocalDate to) {

    /** Longest range a single request may ask for. */
    public static final int MAX_DAYS = 400;

    public DateRange {
        if (from == null || to == null) {
            throw ApiException.badRequest("Both 'from' and 'to' are required");
        }
        if (to.isBefore(from)) {
            throw ApiException.badRequest("'to' must be on or after 'from'");
        }
        if (ChronoUnit.DAYS.between(from, to) >= MAX_DAYS) {
            throw ApiException.badRequest("Date range is too long (max " + MAX_DAYS + " days)");
        }
    }

    public static DateRange of(LocalDate day) {
        return new DateRange(day, day);
    }

    public static DateRange month(YearMonth month) {
        return new DateRange(month.atDay(1), month.atEndOfMonth());
    }

    /** The 7 days ending on (and including) {@code end}. */
    public static DateRange weekEnding(LocalDate end) {
        return new DateRange(end.minusDays(6), end);
    }

    /**
     * Resolves the usual query parameters: either a single {@code date}, or {@code from} + {@code to}.
     * Falls back to {@code today} when nothing is given.
     */
    public static DateRange resolve(LocalDate date, LocalDate from, LocalDate to, LocalDate today) {
        if (from != null || to != null) {
            return new DateRange(from, to);
        }
        return of(date != null ? date : today);
    }

    public List<LocalDate> days() {
        List<LocalDate> days = new ArrayList<>();
        for (LocalDate d = from; !d.isAfter(to); d = d.plusDays(1)) {
            days.add(d);
        }
        return days;
    }

    public boolean contains(LocalDate day) {
        return !day.isBefore(from) && !day.isAfter(to);
    }
}
