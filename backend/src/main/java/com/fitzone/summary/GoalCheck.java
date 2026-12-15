package com.fitzone.summary;

import com.fitzone.common.Macros;

/**
 * When does a day count as "goal hit"? Shared by the dashboard (confetti), reports and badges.
 */
public final class GoalCheck {

    private GoalCheck() {}

    /** Calories within 90-110% of target: close enough on a cut and on a bulk. */
    public static boolean caloriesHit(Macros eaten, Macros target) {
        if (target.calories() <= 0) return false;
        double ratio = eaten.calories() / target.calories();
        return ratio >= 0.90 && ratio <= 1.10;
    }

    /** At least 95% of the protein target. */
    public static boolean proteinHit(Macros eaten, Macros target) {
        return target.protein() > 0 && eaten.protein() >= target.protein() * 0.95;
    }

    /** Fraction of each target reached (1.0 = 100%), for rings and bars. */
    public static Macros progress(Macros eaten, Macros target) {
        return new Macros(
            ratio(eaten.calories(), target.calories()),
            ratio(eaten.protein(), target.protein()),
            ratio(eaten.carbs(), target.carbs()),
            ratio(eaten.fats(), target.fats()));
    }

    private static double ratio(double value, double target) {
        return target <= 0 ? 0 : Math.round(value / target * 1000) / 1000.0;
    }
}
