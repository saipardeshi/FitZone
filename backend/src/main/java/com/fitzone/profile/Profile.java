package com.fitzone.profile;

import java.math.BigDecimal;
import java.time.Instant;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

/**
 * The user's body stats and goal. There is exactly one profile (id "me").
 *
 * @param override       optional manual targets; any non-null field replaces the calculated value
 * @param monthlyBudget  optional monthly gym spend budget in rupees
 */
@Document("profile")
public record Profile(
    @Id String id,
    @Size(max = 40) String name,
    @NotNull @Min(13) @Max(90) Integer age,
    @NotNull @DecimalMin("120") @DecimalMax("230") Double heightCm,
    @NotNull @DecimalMin("30") @DecimalMax("250") Double weightKg,
    @NotNull Gender gender,
    @NotNull ActivityLevel activityLevel,
    @NotNull FitnessGoal goal,
    @Valid TargetOverride override,
    @PositiveOrZero BigDecimal monthlyBudget,
    Instant updatedAt) {

    public static final String SINGLETON_ID = "me";

    public enum Gender { MALE, FEMALE, OTHER }

    public enum ActivityLevel {
        SEDENTARY(1.2), LIGHT(1.375), MODERATE(1.55), ACTIVE(1.725), VERY_ACTIVE(1.9);

        public final double multiplier;

        ActivityLevel(double multiplier) {
            this.multiplier = multiplier;
        }
    }

    public enum FitnessGoal { CUT, MAINTAIN, BULK }

    /** Manual targets. Leave a field empty (null) to use the calculated value. */
    public record TargetOverride(
        @Min(800) @Max(6000) Integer calories,
        @Min(20) @Max(400) Integer protein,
        @Min(0) @Max(900) Integer carbs,
        @Min(10) @Max(300) Integer fats) {}

    public Profile withWeight(double newWeightKg, Instant now) {
        return new Profile(id, name, age, heightCm, newWeightKg, gender, activityLevel, goal, override, monthlyBudget, now);
    }

    public Profile asSingleton(Instant now) {
        return new Profile(SINGLETON_ID, name, age, heightCm, weightKg, gender, activityLevel, goal, override, monthlyBudget, now);
    }
}
