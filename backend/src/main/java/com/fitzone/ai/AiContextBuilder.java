package com.fitzone.ai;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.TextStyle;
import java.time.temporal.ChronoUnit;
import java.util.EnumMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;

import com.fitzone.common.Macros;
import com.fitzone.meal.MealLog;
import com.fitzone.profile.GoalCalculator;
import com.fitzone.profile.ProfileService;
import com.fitzone.report.ReportService;
import com.fitzone.summary.SummaryService;
import com.fitzone.workout.WorkoutLog;
import com.fitzone.workout.WorkoutLog.BodyPart;

/**
 * Turns the user's data into short plain-text blocks for AI prompts.
 * Compact text keeps prompts cheap and is easy for the model to read.
 */
@Component
public class AiContextBuilder {

    private final ProfileService profiles;

    public AiContextBuilder(ProfileService profiles) {
        this.profiles = profiles;
    }

    public String profile() {
        Macros t = profiles.targets();
        String targets = "Daily targets: %s kcal, %s g protein, %s g carbs, %s g fats".formatted(
            n(t.calories()), n(t.protein()), n(t.carbs()), n(t.fats()));
        return profiles.find().map(p -> {
            GoalCalculator.Plan plan = GoalCalculator.plan(p);
            return "Profile: %d y, %s, %s cm, %s kg, activity %s, goal %s (BMR %d, TDEE %d kcal)%s\n%s".formatted(
                p.age(), lower(p.gender()), n(p.heightCm()), d1(p.weightKg()), lower(p.activityLevel()),
                p.goal(), plan.bmr(), plan.tdee(),
                p.monthlyBudget() != null ? ", monthly gym budget Rs " + p.monthlyBudget().toPlainString() : "",
                targets);
        }).orElse("Profile: not filled in yet (targets below are app defaults)\n" + targets);
    }

    /** Today's food, training and spend. */
    public String day(SummaryService.DailySummary s) {
        StringBuilder sb = new StringBuilder();
        sb.append("Date: ").append(s.date()).append(" (").append(dayName(s.date())).append(")\n");
        Macros e = s.totals();
        Macros r = s.remaining();
        sb.append("Eaten: %s kcal, %s g protein, %s g carbs, %s g fats\n".formatted(n(e.calories()), n(e.protein()), n(e.carbs()), n(e.fats())));
        sb.append("Remaining to target: %s kcal, %s g protein, %s g carbs, %s g fats\n".formatted(n(r.calories()), n(r.protein()), n(r.carbs()), n(r.fats())));

        if (s.meals().isEmpty()) {
            sb.append("Meals: none logged yet\n");
        } else {
            sb.append("Meals:\n");
            for (MealLog m : s.meals()) {
                Macros mt = m.getTotals();
                sb.append("- ").append(lower(m.mealType())).append(": ")
                    .append(m.items().stream().map(this::item).collect(Collectors.joining(", ")))
                    .append(" (%s kcal, %s g protein)\n".formatted(n(mt.calories()), n(mt.protein())));
            }
        }

        if (s.workouts().isEmpty()) {
            sb.append("Workout: none logged\n");
        } else {
            s.workouts().forEach(w -> sb.append("Workout: ").append(workout(w)).append('\n'));
        }

        sb.append("Gym spend today: Rs %s; this month: Rs %s\n".formatted(
            money(s.expenseTotal()), money(s.monthExpenseTotal())));
        if (s.weightKg() != null) {
            sb.append("Weigh-in today: ").append(d1(s.weightKg())).append(" kg\n");
        }
        return sb.toString();
    }

    /** One line per day for the last week. */
    public String week(ReportService.Report r) {
        StringBuilder sb = new StringBuilder("date | kcal | protein g | carbs g | fats g | training | spend Rs | weight kg\n");
        for (ReportService.DayPoint d : r.days()) {
            sb.append("%s %s | %s | %s | %s | %s | %s | %s | %s\n".formatted(
                d.date(), dayName(d.date()).substring(0, 3),
                d.mealsLogged() ? n(d.calories()) : "not logged", n(d.protein()), n(d.carbs()), n(d.fats()),
                d.bodyParts().isEmpty() ? "-" : d.bodyParts().stream().map(Enum::name).collect(Collectors.joining("+")),
                money(d.expense()), d.weightKg() == null ? "-" : d1(d.weightKg())));
        }
        Macros a = r.averages();
        sb.append("Days with meals logged: %d/7. Average on logged days: %s kcal, %s g protein.\n".formatted(
            r.daysLogged(), n(a.calories()), n(a.protein())));
        sb.append("Calorie target hit on %d days, protein target hit on %d days. Training days: %d.\n".formatted(
            r.calorieGoalHitDays(), r.proteinGoalHitDays(), r.workoutCount()));
        if (r.weight().change() != null) {
            sb.append("Weight: %s -> %s kg (%+.1f kg)\n".formatted(d1(r.weight().start()), d1(r.weight().end()), r.weight().change()));
        }
        String spend = r.expenseByCategory().stream()
            .filter(c -> c.amount().signum() > 0)
            .map(c -> lower(c.category()) + " Rs " + money(c.amount()))
            .collect(Collectors.joining(", "));
        sb.append("Spend this week: Rs ").append(money(r.expenseTotal())).append(spend.isEmpty() ? "" : " (" + spend + ")").append('\n');
        sb.append("Logging streak: %d days (best %d)\n".formatted(r.streak().current(), r.streak().best()));
        return sb.toString();
    }

    /** Recent sessions with exercises and top sets, newest first. */
    public String recentWorkouts(List<WorkoutLog> recentNewestFirst, LocalDate reference) {
        if (recentNewestFirst.isEmpty()) {
            return "Recent sessions: none logged yet\n";
        }
        StringBuilder sb = new StringBuilder("Recent sessions (newest first):\n");
        for (WorkoutLog w : recentNewestFirst) {
            long ago = ChronoUnit.DAYS.between(w.date(), reference);
            sb.append("- ").append(w.date()).append(" (").append(ago).append(ago == 1 ? " day" : " days").append(" before): ")
                .append(workout(w)).append('\n');
        }
        return sb.toString();
    }

    /** "CHEST: 3 days ago" for every muscle group (or "not in recent logs"). */
    public String daysSinceTrained(List<WorkoutLog> recentNewestFirst, LocalDate reference) {
        Map<BodyPart, LocalDate> last = new EnumMap<>(BodyPart.class);
        for (WorkoutLog w : recentNewestFirst) {
            w.bodyParts().forEach(bp -> last.putIfAbsent(bp, w.date()));
        }
        StringBuilder sb = new StringBuilder("Days since each muscle group was trained (before ").append(reference).append("):\n");
        for (BodyPart bp : BodyPart.values()) {
            if (bp == BodyPart.REST) continue;
            LocalDate d = last.get(bp);
            sb.append("- ").append(bp).append(": ")
                .append(d == null ? "not in recent logs" : ChronoUnit.DAYS.between(d, reference) + " days").append('\n');
        }
        return sb.toString();
    }

    private String workout(WorkoutLog w) {
        String parts = w.bodyParts().stream().map(Enum::name).collect(Collectors.joining("+"));
        String exercises = w.exercises() == null || w.exercises().isEmpty() ? "" : "; " + w.exercises().stream()
            .map(e -> {
                var sets = e.sets() == null ? List.<WorkoutLog.SetEntry>of() : e.sets();
                String setText = sets.stream()
                    .map(s -> s.reps() + (s.weightKg() != null && s.weightKg() > 0 ? "x" + d1(s.weightKg()) + "kg" : " reps"))
                    .collect(Collectors.joining(", "));
                return e.name() + (setText.isEmpty() ? "" : " [" + setText + "]");
            })
            .collect(Collectors.joining("; "));
        String duration = w.durationMinutes() != null ? ", " + w.durationMinutes() + " min" : "";
        return parts + duration + exercises;
    }

    private String item(MealLog.MealItem i) {
        String unit = i.unit() == null ? "" : " " + i.unit();
        return d1(i.quantity()) + unit + " " + i.name();
    }

    static String n(double v) {
        return String.valueOf(Math.round(v));
    }

    static String d1(double v) {
        return v == Math.rint(v) ? String.valueOf((long) v) : String.format(Locale.ROOT, "%.1f", v);
    }

    static String money(BigDecimal v) {
        return v == null ? "0" : v.stripTrailingZeros().toPlainString();
    }

    static String lower(Enum<?> e) {
        return e.name().toLowerCase(Locale.ROOT).replace('_', ' ');
    }

    static String dayName(LocalDate d) {
        return d.getDayOfWeek().getDisplayName(TextStyle.FULL, Locale.ENGLISH);
    }
}
