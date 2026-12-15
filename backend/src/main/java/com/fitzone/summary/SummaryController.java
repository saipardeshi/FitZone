package com.fitzone.summary;

import java.time.Clock;
import java.time.LocalDate;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * GET /api/summary?date=2026-12-15  (default today)
 * Targets, totals, remaining, progress, goal flags, meals, workouts, expenses and weight for one day.
 */
@RestController
public class SummaryController {

    private final SummaryService service;
    private final Clock clock;

    public SummaryController(SummaryService service, Clock clock) {
        this.service = service;
        this.clock = clock;
    }

    @GetMapping("/api/summary")
    public SummaryService.DailySummary summary(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return service.forDate(date != null ? date : LocalDate.now(clock));
    }
}
