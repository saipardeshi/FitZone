package com.fitzone.report;

import java.time.Clock;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * GET /api/reports?range=week|month&date=2026-12-15   charts, streak and badges
 * GET /api/reports/calendar?month=2026-12               history calendar (click a day -> /api/summary?date=)
 * GET /api/reports/achievements                         badges only
 */
@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService service;
    private final Clock clock;

    public ReportController(ReportService service, Clock clock) {
        this.service = service;
        this.clock = clock;
    }

    @GetMapping
    public ReportService.Report report(@RequestParam(defaultValue = "week") String range,
                                       @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return service.report(ReportService.parseRange(range), date != null ? date : LocalDate.now(clock));
    }

    @GetMapping("/calendar")
    public List<ReportService.CalendarDay> calendar(
            @RequestParam(required = false) @DateTimeFormat(pattern = "yyyy-MM") YearMonth month) {
        return service.calendar(month != null ? month : YearMonth.now(clock));
    }

    @GetMapping("/achievements")
    public List<Achievements.Achievement> achievements() {
        return service.achievements();
    }
}
