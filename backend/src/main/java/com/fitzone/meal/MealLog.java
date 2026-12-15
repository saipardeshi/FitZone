package com.fitzone.meal;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.Transient;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fitzone.common.Macros;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

/**
 * One meal on one day (for example "Lunch on 2026-12-15") with its food items.
 * A day can have several logs of the same type; the UI groups them.
 */
@Document("meal_logs")
public record MealLog(
    @Id String id,
    @NotNull @Indexed LocalDate date,
    @NotNull MealType mealType,
    @NotEmpty @Size(max = 40) List<@Valid @NotNull MealItem> items,
    @Size(max = 300) String note,
    Source source,
    Instant createdAt) {

    public enum MealType { BREAKFAST, LUNCH, SNACK, DINNER }

    /** How the meal was entered. */
    public enum Source { MANUAL, AI_TEXT, AI_PHOTO }

    /**
     * One food in a meal. Nutrition is for the whole quantity eaten.
     * If {@code foodItemId} is set and the nutrition fields are left empty, the server fills them
     * from the food database (quantity = grams for per-100 g foods, pieces for per-piece foods).
     *
     * @param unit  free text: "g", "piece", "bowl", "scoop", "ml"...
     * @param grams estimated weight in grams, when known
     */
    public record MealItem(
        String foodItemId,
        @NotBlank @Size(max = 80) String name,
        @NotNull @Positive @DecimalMax("5000") Double quantity,
        @Size(max = 20) String unit,
        @PositiveOrZero @DecimalMax("5000") Double grams,
        @PositiveOrZero @DecimalMax("10000") Double calories,
        @PositiveOrZero @DecimalMax("1000") Double protein,
        @PositiveOrZero @DecimalMax("1000") Double carbs,
        @PositiveOrZero @DecimalMax("1000") Double fats) {

        public Macros macros() {
            return new Macros(nz(calories), nz(protein), nz(carbs), nz(fats));
        }

        boolean hasNutrition() {
            return calories != null && protein != null && carbs != null && fats != null;
        }

        MealItem withNutrition(Macros m) {
            return new MealItem(foodItemId, name, quantity, unit, grams, m.calories(), m.protein(), m.carbs(), m.fats());
        }

        private static double nz(Double d) {
            return d == null ? 0 : d;
        }
    }

    /** Sum of all items. Sent to the UI as "totals"; not stored in MongoDB. */
    @Transient
    @JsonProperty(value = "totals", access = JsonProperty.Access.READ_ONLY)
    public Macros getTotals() {
        return items == null ? Macros.ZERO
            : items.stream().map(MealItem::macros).reduce(Macros.ZERO, Macros::plus).rounded();
    }

    MealLog withServerFields(String newId, List<MealItem> filledItems, Instant created) {
        return new MealLog(newId, date, mealType, filledItems, note, source == null ? Source.MANUAL : source, created);
    }
}
