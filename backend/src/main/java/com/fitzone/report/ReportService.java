package com.fitzone.report;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.NavigableSet;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;

import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.stereotype.Service;

import com.fitzone.common.ApiException;
import com.fitzone.common.DateRange;
import com.fitzone.common.Macros;
import com.fitzone.expense.Expense;
import com.fitzone.expense.ExpenseService;
import com.fitzone.meal.MealService;
import com.fitzone.profile.ProfileService;
import com.fitzone.summary.GoalCheck;
import com.fitzone.weight.WeightLogRepository;
import com.fitzone.workout.WorkoutLog;
import com.fitzone.workout.WorkoutService;

/**
 * Weekly / monthly charts, the history calendar, streaks and badges.
 */
@Service
public class ReportService {

    public enum Range { WEEK, MONTH }

    /** One point on the charts. Numbers are 0 on days with nothing logged. */
    public record DayPoint(LocalDate date, double calories, double protein, double carbs, double fats,
                           Double weightKg, BigDecimal expense, boolean workedOut, Set<WorkoutLog.BodyPart> bodyParts,
                           boolean mealsLogged, boolean caloriesHit, boolean proteinHit) {}

    public record CategoryAmount(Expense.Category category, BigDecimal amount) {}

    public record WeightChange(Double start, Double end, Double change) {}

    public record Report(Range range, LocalDate from, LocalDate to, Macros targets, List<DayPoint> days,
                         Macros averages, int daysLogged, int workoutCount, int calorieGoalHitDays,
                         int proteinGoalHitDays, List<CategoryAmount> expenseByCategory, BigDecimal expenseTotal,
                         WeightChange weight, Streaks.Streak streak, List<Achievements.Achievement> achievements) {}

    public record CalendarDay(LocalDate date, boolean hasMeals, boolean hasWorkout, boolean hasExpense,
                              double calories, boolean caloriesHit, boolean proteinHit,
                              Set<WorkoutLog.BodyPart> bodyParts) {}

    private final MealService meals;
    private final WorkoutService workouts;
    private final ExpenseService expenses;
    private final WeightLogRepository weights;
    private final ProfileService profiles;
    private final MongoTemplate mongo;
    private final Clock clock;

    public ReportService(MealService meals, WorkoutService workouts, ExpenseService expenses,
                         WeightLogRepository weights, ProfileService profiles, MongoTemplate mongo, Clock clock) {
        this.meals = meals;
        this.workouts = workouts;
        this.expenses = expenses;
        this.weights = weights;
        this.profiles = profiles;
        this.mongo = mongo;
        this.clock = clock;
    }

    public static Range parseRange(String value) {
        try {
            return Range.valueOf(value.trim().toUpperCase());
        } catch (Exception e) {
            throw ApiException.badRequest("range must be 'week' or 'month'");
        }
    }

    /** week = the 7 days ending on {@code anchor}; month = the calendar month containing it. */
    public Report report(Range range, LocalDate anchor) {
        DateRange dr = range == Range.WEEK ? DateRange.weekEnding(anchor) : DateRange.month(YearMonth.from(anchor));
        Macros targets = profiles.targets();

        Map<LocalDate, Macros> nutrition = meals.dailyTotals(dr);
        List<WorkoutLog> sessions = workouts.list(dr);
        Map<LocalDate, Set<WorkoutLog.BodyPart>> trained = bodyPartsByDay(sessions);
        List<Expense> spend = expenses.list(dr);
        Map<LocalDate, BigDecimal> spendByDay = ExpenseService.byDay(spend);
        Map<LocalDate, Double> weightByDay = new TreeMap<>();
        weights.findInRange(dr.from(), dr.to()).forEach(w -> weightByDay.put(w.date(), w.weightKg()));

        List<DayPoint> points = new ArrayList<>();
        for (LocalDate d : dr.days()) {
            Macros m = nutrition.getOrDefault(d, Macros.ZERO);
            boolean logged = nutrition.containsKey(d);
            Set<WorkoutLog.BodyPart> parts = trained.getOrDefault(d, Set.of());
            points.add(new DayPoint(d, m.calories(), m.protein(), m.carbs(), m.fats(), weightByDay.get(d),
                spendByDay.getOrDefault(d, BigDecimal.ZERO), isWorkout(parts), parts, logged,
                logged && GoalCheck.caloriesHit(m, targets), logged && GoalCheck.proteinHit(m, targets)));
        }

        int daysLogged = nutrition.size();
        Macros avg = daysLogged == 0 ? Macros.ZERO
            : nutrition.values().stream().reduce(Macros.ZERO, Macros::plus).times(1.0 / daysLogged).rounded();

        List<CategoryAmount> byCategory = ExpenseService.byCategory(spend).entrySet().stream()
            .map(e -> new CategoryAmount(e.getKey(), e.getValue())).toList();

        List<Double> ws = new ArrayList<>(weightByDay.values());
        WeightChange weight = ws.isEmpty() ? new WeightChange(null, null, null)
            : new WeightChange(ws.getFirst(), ws.getLast(), Macros.round1(ws.getLast() - ws.getFirst()));

        int workoutDays = (int) trained.values().stream().filter(ReportService::isWorkout).count();
        Streaks.Streak streak = streak(); // computed once, shared with the achievements

        return new Report(range, dr.from(), dr.to(), targets, points, avg, daysLogged, workoutDays,
            (int) points.stream().filter(DayPoint::caloriesHit).count(),
            (int) points.stream().filter(DayPoint::proteinHit).count(),
            byCategory, ExpenseService.sum(spend), weight, streak, achievements(streak));
    }

    /** One entry per day of the month, for the history calendar. */
    public List<CalendarDay> calendar(YearMonth month) {
        DateRange dr = DateRange.month(month);
        Macros targets = profiles.targets();
        Map<LocalDate, Macros> nutrition = meals.dailyTotals(dr);
        Map<LocalDate, Set<WorkoutLog.BodyPart>> trained = bodyPartsByDay(workouts.list(dr));
        Set<LocalDate> spendDays = ExpenseService.byDay(expenses.list(dr)).keySet();

        return dr.days().stream().map(d -> {
            Macros m = nutrition.get(d);
            // A logged rest day is not a workout (same rule as the reports)
            return new CalendarDay(d, m != null, isWorkout(trained.getOrDefault(d, Set.of())), spendDays.contains(d),
                m == null ? 0 : m.calories(),
                m != null && GoalCheck.caloriesHit(m, targets),
                m != null && GoalCheck.proteinHit(m, targets),
                trained.getOrDefault(d, Set.of()));
        }).toList();
    }

    public Streaks.Streak streak() {
        NavigableSet<LocalDate> active = new TreeSet<>();
        active.addAll(distinctDates("meal_logs"));
        active.addAll(distinctDates("workout_logs"));
        return Streaks.compute(active, LocalDate.now(clock));
    }

    public List<Achievements.Achievement> achievements() {
        return achievements(streak());
    }

    private List<Achievements.Achievement> achievements(Streaks.Streak streak) {
        Macros targets = profiles.targets();
        Map<LocalDate, Macros> all = meals.allDailyTotals();
        long proteinDays = all.values().stream().filter(m -> GoalCheck.proteinHit(m, targets)).count();
        long calorieDays = all.values().stream().filter(m -> GoalCheck.caloriesHit(m, targets)).count();
        Achievements.Stats stats = new Achievements.Stats(
            all.size(), streak.best(), workoutDayCount(), proteinDays, calorieDays,
            meals.countAiLogged(), weights.count());
        return Achievements.evaluate(stats);
    }

    /** Training sessions, not counting logged rest days. */
    private long workoutDayCount() {
        return mongo.getCollection("workout_logs")
            .countDocuments(new org.bson.Document("bodyParts", new org.bson.Document("$ne", "REST")));
    }

    private List<LocalDate> distinctDates(String collection) {
        List<LocalDate> dates = new ArrayList<>();
        for (String s : mongo.getCollection(collection).distinct("date", String.class)) {
            dates.add(LocalDate.parse(s));
        }
        return dates;
    }

    private static Map<LocalDate, Set<WorkoutLog.BodyPart>> bodyPartsByDay(List<WorkoutLog> sessions) {
        Map<LocalDate, Set<WorkoutLog.BodyPart>> map = new TreeMap<>();
        sessions.forEach(w -> map.computeIfAbsent(w.date(), d -> new LinkedHashSet<>()).addAll(w.bodyParts()));
        return map;
    }

    private static boolean isWorkout(Set<WorkoutLog.BodyPart> parts) {
        return parts.stream().anyMatch(p -> p != WorkoutLog.BodyPart.REST);
    }
}
