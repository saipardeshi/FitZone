package com.fitzone.report;

import java.util.List;

/**
 * Badges, worked out from the user's history each time (nothing extra to store or keep in sync).
 */
public final class Achievements {

    /** Counts the badges are based on. */
    public record Stats(long mealsLogged, int bestStreak, long workouts, long proteinHitDays,
                        long calorieHitDays, long aiMealsLogged, long weighIns) {}

    /**
     * @param icon     icon name for the frontend (lucide-react)
     * @param progress current value, capped at target
     */
    public record Achievement(String id, String title, String description, String icon,
                              boolean unlocked, long progress, long target) {}

    private Achievements() {}

    public static List<Achievement> evaluate(Stats s) {
        return List.of(
            badge("first-meal", "First Bite", "Log your first meal", "utensils", s.mealsLogged(), 1),
            badge("streak-7", "Week Warrior", "Log something 7 days in a row", "flame", s.bestStreak(), 7),
            badge("streak-30", "Iron Discipline", "Log something 30 days in a row", "shield", s.bestStreak(), 30),
            badge("workouts-10", "Getting Strong", "Complete 10 workouts", "dumbbell", s.workouts(), 10),
            badge("workouts-50", "Gym Regular", "Complete 50 workouts", "trophy", s.workouts(), 50),
            badge("workouts-100", "Centurion", "Complete 100 workouts", "crown", s.workouts(), 100),
            badge("protein-7", "Protein Pro", "Hit your protein goal on 7 days", "beef", s.proteinHitDays(), 7),
            badge("protein-30", "Protein Machine", "Hit your protein goal on 30 days", "zap", s.proteinHitDays(), 30),
            badge("calories-7", "Calorie Commander", "Land within 10% of your calorie target on 7 days", "target", s.calorieHitDays(), 7),
            badge("ai-meal", "AI Foodie", "Log a meal with the AI meal logger", "sparkles", s.aiMealsLogged(), 1),
            badge("weigh-10", "Scale Tracker", "Log your weight 10 times", "scale", s.weighIns(), 10));
    }

    private static Achievement badge(String id, String title, String desc, String icon, long value, long target) {
        return new Achievement(id, title, desc, icon, value >= target, Math.min(value, target), target);
    }
}
