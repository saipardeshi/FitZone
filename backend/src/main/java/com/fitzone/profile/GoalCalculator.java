package com.fitzone.profile;

import com.fitzone.common.Macros;
import com.fitzone.profile.Profile.FitnessGoal;
import com.fitzone.profile.Profile.Gender;

/**
 * BMR / TDEE and suggested daily targets.
 *
 * <ul>
 *   <li>BMR: Mifflin-St Jeor equation.</li>
 *   <li>TDEE: BMR x activity multiplier.</li>
 *   <li>Calories: cut = TDEE - 20%, maintain = TDEE, bulk = TDEE + 10%.</li>
 *   <li>Protein: 2.2 g/kg on a cut, 1.8 g/kg maintaining, 2.0 g/kg bulking.</li>
 *   <li>Fats: 25% of calories. Carbs: whatever calories remain.</li>
 * </ul>
 */
public final class GoalCalculator {

    /** Never suggest fewer calories than this. */
    static final int MIN_CALORIES = 1200;

    private GoalCalculator() {}

    public record Plan(int bmr, int tdee, Macros suggested, Macros targets) {}

    /** Suggested values from body stats, then manual overrides applied on top. */
    public static Plan plan(Profile p) {
        double bmr = bmr(p.gender(), p.weightKg(), p.heightCm(), p.age());
        double tdee = bmr * p.activityLevel().multiplier;
        Macros suggested = suggest(tdee, p.weightKg(), p.goal());
        Macros targets = applyOverride(suggested, p.override());
        return new Plan((int) Math.round(bmr), (int) Math.round(tdee), suggested, targets);
    }

    static double bmr(Gender gender, double weightKg, double heightCm, int age) {
        double base = 10 * weightKg + 6.25 * heightCm - 5 * age;
        return switch (gender) {
            case MALE -> base + 5;
            case FEMALE -> base - 161;
            case OTHER -> base - 78; // midpoint of the two constants
        };
    }

    static Macros suggest(double tdee, double weightKg, FitnessGoal goal) {
        double calories = switch (goal) {
            case CUT -> tdee * 0.80;
            case MAINTAIN -> tdee;
            case BULK -> tdee * 1.10;
        };
        calories = Math.max(MIN_CALORIES, roundTo(calories, 10));

        double proteinPerKg = switch (goal) {
            case CUT -> 2.2;
            case MAINTAIN -> 1.8;
            case BULK -> 2.0;
        };
        double protein = Math.round(weightKg * proteinPerKg);
        double fats = Math.round(calories * 0.25 / 9);
        double carbs = Math.max(0, Math.round((calories - protein * 4 - fats * 9) / 4));
        return new Macros(calories, protein, carbs, fats);
    }

    static Macros applyOverride(Macros s, Profile.TargetOverride o) {
        if (o == null) {
            return s;
        }
        double calories = o.calories() != null ? o.calories() : s.calories();
        double protein = o.protein() != null ? o.protein() : s.protein();
        // Macros left blank are re-derived so the targets still add up to the calorie target:
        // fats stay 25% of (custom) calories, carbs take whatever energy is left.
        double fats = o.fats() != null ? o.fats()
            : o.calories() != null ? Math.round(calories * 0.25 / 9) : s.fats();
        double carbs = o.carbs() != null ? o.carbs()
            : Math.max(0, Math.round((calories - protein * 4 - fats * 9) / 4));
        return new Macros(calories, protein, carbs, fats);
    }

    private static double roundTo(double value, int step) {
        return Math.round(value / step) * (double) step;
    }
}
