package com.fitzone.meal;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

import org.springframework.stereotype.Service;

import com.fitzone.common.ApiException;
import com.fitzone.common.DateRange;
import com.fitzone.common.Macros;
import com.fitzone.food.FoodItem;
import com.fitzone.food.FoodService;
import com.fitzone.meal.MealLog.MealItem;

/**
 * Meal CRUD plus per-day nutrition totals used by the dashboard, reports and AI.
 */
@Service
public class MealService {

    private final MealLogRepository repo;
    private final FoodService foods;
    private final Clock clock;

    public MealService(MealLogRepository repo, FoodService foods, Clock clock) {
        this.repo = repo;
        this.foods = foods;
        this.clock = clock;
    }

    public List<MealLog> list(DateRange range) {
        return repo.findInRange(range.from(), range.to());
    }

    public MealLog get(String id) {
        return repo.findById(id).orElseThrow(() -> ApiException.notFound("Meal"));
    }

    public MealLog create(MealLog meal) {
        return repo.save(meal.withServerFields(null, fillNutrition(meal.items()), clock.instant()));
    }

    public MealLog update(String id, MealLog meal) {
        MealLog existing = get(id);
        return repo.save(meal.withServerFields(id, fillNutrition(meal.items()), existing.createdAt()));
    }

    public void delete(String id) {
        if (!repo.existsById(id)) {
            throw ApiException.notFound("Meal");
        }
        repo.deleteById(id);
    }

    /** Nutrition eaten on each day in the range. Days with no meals are absent. */
    public Map<LocalDate, Macros> dailyTotals(DateRange range) {
        Map<LocalDate, Macros> totals = new TreeMap<>();
        for (MealLog m : list(range)) {
            totals.merge(m.date(), m.getTotals(), Macros::plus);
        }
        totals.replaceAll((d, m) -> m.rounded());
        return totals;
    }

    /** Totals for every day ever logged (achievements, best streaks). Fine for one user's history. */
    public Map<LocalDate, Macros> allDailyTotals() {
        Map<LocalDate, Macros> totals = new TreeMap<>();
        for (MealLog m : repo.findAll()) {
            totals.merge(m.date(), m.getTotals(), Macros::plus);
        }
        return totals;
    }

    public long countAiLogged() {
        return repo.countBySource(MealLog.Source.AI_TEXT) + repo.countBySource(MealLog.Source.AI_PHOTO);
    }

    /**
     * Auto-fill: an item that names a database food but has no nutrition numbers gets them calculated
     * from its quantity. Items that already have numbers (typed in, or edited AI results) are kept as is.
     */
    private List<MealItem> fillNutrition(List<MealItem> items) {
        return items.stream().map(item -> {
            if (item.hasNutrition()) {
                return item;
            }
            FoodItem food = foods.find(item.foodItemId()).orElseThrow(() -> ApiException.badRequest(
                "'" + item.name() + "' needs calories, protein, carbs and fats (or a foodItemId to fill them in)"));
            return item.withNutrition(food.macrosFor(item.quantity()));
        }).toList();
    }
}
