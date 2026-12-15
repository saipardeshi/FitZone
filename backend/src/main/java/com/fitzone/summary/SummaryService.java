package com.fitzone.summary;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.EnumMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.stereotype.Service;

import com.fitzone.common.DateRange;
import com.fitzone.common.Macros;
import com.fitzone.expense.Expense;
import com.fitzone.expense.ExpenseService;
import com.fitzone.meal.MealLog;
import com.fitzone.meal.MealService;
import com.fitzone.profile.ProfileService;
import com.fitzone.weight.WeightLog;
import com.fitzone.weight.WeightLogRepository;
import com.fitzone.workout.WorkoutLog;
import com.fitzone.workout.WorkoutService;

/**
 * Everything the dashboard needs for one day, in one call.
 */
@Service
public class SummaryService {

    public record DailySummary(
        LocalDate date,
        boolean profileComplete,
        Macros targets,
        Macros totals,
        Macros remaining,
        Macros progress,
        GoalsHit goalsHit,
        Map<MealLog.MealType, Macros> totalsByMealType,
        List<MealLog> meals,
        List<WorkoutLog> workouts,
        Set<WorkoutLog.BodyPart> trainedBodyParts,
        List<Expense> expenses,
        BigDecimal expenseTotal,
        BigDecimal monthExpenseTotal,
        Double weightKg) {}

    public record GoalsHit(boolean calories, boolean protein) {}

    private final ProfileService profiles;
    private final MealService meals;
    private final WorkoutService workouts;
    private final ExpenseService expenses;
    private final WeightLogRepository weights;

    public SummaryService(ProfileService profiles, MealService meals, WorkoutService workouts,
                          ExpenseService expenses, WeightLogRepository weights) {
        this.profiles = profiles;
        this.meals = meals;
        this.workouts = workouts;
        this.expenses = expenses;
        this.weights = weights;
    }

    public DailySummary forDate(LocalDate date) {
        DateRange day = DateRange.of(date);
        Macros targets = profiles.targets();

        List<MealLog> dayMeals = meals.list(day);
        Map<MealLog.MealType, Macros> byType = new EnumMap<>(MealLog.MealType.class);
        for (MealLog.MealType t : MealLog.MealType.values()) {
            byType.put(t, Macros.ZERO);
        }
        dayMeals.forEach(m -> byType.merge(m.mealType(), m.getTotals(), Macros::plus));
        byType.replaceAll((t, m) -> m.rounded());
        Macros totals = byType.values().stream().reduce(Macros.ZERO, Macros::plus).rounded();

        List<WorkoutLog> dayWorkouts = workouts.list(day);
        Set<WorkoutLog.BodyPart> trained = new LinkedHashSet<>();
        dayWorkouts.forEach(w -> trained.addAll(w.bodyParts()));

        ExpenseService.Totals money = expenses.totals(date);

        return new DailySummary(
            date,
            profiles.find().isPresent(),
            targets,
            totals,
            targets.minus(totals).rounded(),
            GoalCheck.progress(totals, targets),
            new GoalsHit(GoalCheck.caloriesHit(totals, targets), GoalCheck.proteinHit(totals, targets)),
            byType,
            dayMeals,
            dayWorkouts,
            trained,
            expenses.list(day),
            money.dayTotal(),
            money.monthTotal(),
            weights.findByDate(date).map(WeightLog::weightKg).orElse(null));
    }
}
