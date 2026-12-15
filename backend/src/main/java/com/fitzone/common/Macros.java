package com.fitzone.common;

/**
 * Calories (kcal) plus the three macronutrients in grams.
 * Used for meal totals, daily totals, targets and remaining amounts.
 */
public record Macros(double calories, double protein, double carbs, double fats) {

    public static final Macros ZERO = new Macros(0, 0, 0, 0);

    public Macros plus(Macros o) {
        return new Macros(calories + o.calories, protein + o.protein, carbs + o.carbs, fats + o.fats);
    }

    public Macros minus(Macros o) {
        return new Macros(calories - o.calories, protein - o.protein, carbs - o.carbs, fats - o.fats);
    }

    public Macros times(double factor) {
        return new Macros(calories * factor, protein * factor, carbs * factor, fats * factor);
    }

    /** Rounds calories to whole kcal and macros to one decimal, for display and storage. */
    public Macros rounded() {
        return new Macros(Math.round(calories), round1(protein), round1(carbs), round1(fats));
    }

    /** Energy implied by the macros (4 kcal/g protein and carbs, 9 kcal/g fat). */
    public double caloriesFromMacros() {
        return protein * 4 + carbs * 4 + fats * 9;
    }

    public static double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }
}
