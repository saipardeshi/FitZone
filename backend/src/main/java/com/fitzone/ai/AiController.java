package com.fitzone.ai;

import java.io.IOException;
import java.time.Clock;
import java.time.LocalDate;
import java.util.Map;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.MediaType;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.fitzone.ai.dto.WeeklyInsight;
import com.fitzone.ai.dto.WorkoutSuggestion;
import com.fitzone.common.ApiException;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * GET  /api/ai/status                                    is AI configured? which model?
 * POST /api/ai/meal-parse  (JSON)  {"text": "2 roti, dal, 1 bowl rice, 2 eggs"}
 * POST /api/ai/meal-parse  (multipart) image=@photo.jpg [note=...]
 * POST /api/ai/coach       {"message": "...", "history": [...], "date": "2026-12-15"}
 * GET  /api/ai/weekly-insight?date=2026-12-15&refresh=false     (7 days ending on date)
 * GET  /api/ai/workout-suggestion?date=2026-12-16&refresh=false (default: tomorrow)
 *
 * Every response is structured JSON validated on the server. Errors come back as problem JSON with
 * a user-friendly "detail" (503 not configured, 429 busy, 502 bad AI output, 504 network).
 */
@RestController
@RequestMapping("/api/ai")
@Validated
public class AiController {

    public record MealTextRequest(@NotBlank @Size(max = 1000) String text) {}

    private final ClaudeClient claude;
    private final MealParseService mealParser;
    private final CoachService coach;
    private final InsightService insights;
    private final Clock clock;

    public AiController(ClaudeClient claude, MealParseService mealParser, CoachService coach,
                        InsightService insights, Clock clock) {
        this.claude = claude;
        this.mealParser = mealParser;
        this.coach = coach;
        this.insights = insights;
        this.clock = clock;
    }

    @GetMapping("/status")
    public Map<String, Object> status() {
        return Map.of("configured", claude.isConfigured(), "model", claude.model());
    }

    @PostMapping(value = "/meal-parse", consumes = MediaType.APPLICATION_JSON_VALUE)
    public MealParseService.MealParseResponse parseText(@Valid @RequestBody MealTextRequest req) {
        return mealParser.parseText(req.text());
    }

    @PostMapping(value = "/meal-parse", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public MealParseService.MealParseResponse parsePhoto(@RequestPart("image") MultipartFile image,
                                                         @RequestPart(value = "note", required = false) String note) {
        if (image.isEmpty()) {
            throw ApiException.badRequest("Please attach a photo.");
        }
        if (note != null && note.length() > 500) {
            throw ApiException.badRequest("Note is too long (max 500 characters).");
        }
        try {
            return mealParser.parsePhoto(image.getBytes(), note);
        } catch (IOException e) {
            throw ApiException.badRequest("Could not read the uploaded photo.");
        }
    }

    @PostMapping("/coach")
    public CoachService.CoachResponse chat(@Valid @RequestBody CoachService.CoachRequest req) {
        return coach.chat(req);
    }

    @GetMapping("/weekly-insight")
    public InsightService.Cached<WeeklyInsight> weekly(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(defaultValue = "false") boolean refresh) {
        return insights.weekly(date != null ? date : LocalDate.now(clock), refresh);
    }

    @GetMapping("/workout-suggestion")
    public InsightService.Cached<WorkoutSuggestion> workout(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(defaultValue = "false") boolean refresh) {
        return insights.workout(date != null ? date : LocalDate.now(clock).plusDays(1), refresh);
    }
}
