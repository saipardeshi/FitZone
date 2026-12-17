package com.fitzone.ai;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

import com.fitzone.ai.dto.WeeklyInsight;
import com.fitzone.ai.dto.WorkoutSuggestion;
import com.fitzone.report.ReportService;
import com.fitzone.workout.WorkoutLog;
import com.fitzone.workout.WorkoutService;

/**
 * AI Weekly Insights and AI Workout Suggestion. Results are saved per date and reused
 * until the user asks to regenerate.
 */
@Service
public class InsightService {

    public record Cached<T>(T insight, LocalDate date, String model, Instant generatedAt, boolean cached) {}

    private static final String WEEKLY_PROMPT = """
        You are FitZone's weekly review coach for one gym-goer in India.
        Review their last 7 days below and write an honest, motivating review.

        - wins: specific things done well, with numbers ("Hit protein on 5 of 7 days").
        - mistakes: specific misses, with numbers ("Calories 600 over target on Saturday", "No leg day this week").
        - nextWeekTips: 3 to 5 concrete actions for next week; use Indian foods and realistic habits.
          They eat vegetarian food plus eggs: never suggest chicken, fish, mutton or any other meat or seafood.
        - score: 0-100 for consistency (days logged, calorie and protein adherence, training frequency).
        - If there is little data, say so kindly and focus the tips on logging every day.
        """;

    private static final String WORKOUT_PROMPT = """
        You plan the next gym session for one gym-goer in India, based on their recent training and recovery.

        Rules:
        - Do not train a muscle group hard if it was trained in the last 48 hours.
        - Balance push, pull and legs across the week; bring back groups that have been skipped longest.
        - Suggest REST or light active recovery after 5 or more training days in a row,
          or when recent calories are far below target.
        - Match the goal: on a cut keep weights heavy with moderate volume; on a bulk aim for progressive overload.
        - Reuse their exercise names. When you know last session's numbers, suggest a small progression in tip
          (for example +2.5 kg, or +1 rep per set).
        - 4 to 7 exercises (none for a rest day), 2 to 5 working sets each, reps as a range like "8-10".
        """;

    private final ClaudeClient claude;
    private final AiContextBuilder context;
    private final ReportService reports;
    private final WorkoutService workouts;
    private final AiInsightRepository repo;
    private final Clock clock;

    public InsightService(ClaudeClient claude, AiContextBuilder context, ReportService reports,
                          WorkoutService workouts, AiInsightRepository repo, Clock clock) {
        this.claude = claude;
        this.context = context;
        this.reports = reports;
        this.workouts = workouts;
        this.repo = repo;
        this.clock = clock;
    }

    /** Review of the 7 days ending on {@code end}. */
    public Cached<WeeklyInsight> weekly(LocalDate end, boolean refresh) {
        Optional<AiInsight> saved = repo.findByTypeAndDate(AiInsight.Type.WEEKLY_INSIGHT, end);
        if (!refresh && saved.isPresent() && saved.get().weekly() != null) {
            AiInsight s = saved.get();
            return new Cached<>(s.weekly(), end, s.model(), s.createdAt(), true);
        }

        String system = WEEKLY_PROMPT
            + "\n# User data\n" + context.profile()
            + "\n## Last 7 days (ending " + end + ")\n" + context.week(reports.report(ReportService.Range.WEEK, end))
            + "\n## Training\n" + context.recentWorkouts(workouts.recentBefore(end.plusDays(1)).stream()
                .filter(w -> !w.date().isBefore(end.minusDays(6))).toList(), end);

        ClaudeClient.Result<WeeklyInsight> result = claude.structured("weekly-insight", WeeklyInsight.class, system, false,
            b -> b.addUserMessage("Write my weekly review."));
        AiInsight row = save(saved, AiInsight.Type.WEEKLY_INSIGHT, end, result.value(), null, result.model());
        return new Cached<>(row.weekly(), end, row.model(), row.createdAt(), false);
    }

    /** Plan for {@code day} (usually tomorrow) from sessions before it. */
    public Cached<WorkoutSuggestion> workout(LocalDate day, boolean refresh) {
        Optional<AiInsight> saved = repo.findByTypeAndDate(AiInsight.Type.WORKOUT_SUGGESTION, day);
        if (!refresh && saved.isPresent() && saved.get().workout() != null) {
            AiInsight s = saved.get();
            return new Cached<>(s.workout(), day, s.model(), s.createdAt(), true);
        }

        List<WorkoutLog> recent = workouts.recentBefore(day);
        LocalDate lastDay = day.minusDays(1);
        String system = WORKOUT_PROMPT
            + "\n# User data\n" + context.profile()
            + "\n" + context.daysSinceTrained(recent, day)
            + "\n" + context.recentWorkouts(recent, day)
            + "\n## Nutrition, last 7 days\n" + context.week(reports.report(ReportService.Range.WEEK, lastDay));

        ClaudeClient.Result<WorkoutSuggestion> result = claude.structured("workout-suggestion", WorkoutSuggestion.class,
            system, false, b -> b.addUserMessage("Plan my session for " + day + " ("
                + AiContextBuilder.dayName(day) + ")."));
        AiInsight row = save(saved, AiInsight.Type.WORKOUT_SUGGESTION, day, null, result.value(), result.model());
        return new Cached<>(row.workout(), day, row.model(), row.createdAt(), false);
    }

    private AiInsight save(Optional<AiInsight> existing, AiInsight.Type type, LocalDate date,
                           WeeklyInsight weekly, WorkoutSuggestion workout, String model) {
        String id = existing.map(AiInsight::id).orElse(null);
        return repo.save(new AiInsight(id, type, date, weekly, workout, model, clock.instant()));
    }
}
