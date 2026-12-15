package com.fitzone.ai.dto;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonPropertyDescription;
import com.fitzone.meal.MealLog;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

/**
 * What Claude returns for the AI meal logger (schema sent to the API).
 * The Jakarta annotations are checked on our side after parsing.
 */
public record MealParseResult(
    @JsonPropertyDescription("Every food item found, in the order mentioned or seen. Empty list if there is no food.")
    @NotNull @Size(max = 30) List<@Valid @NotNull ParsedFood> items,

    @JsonPropertyDescription("Most likely meal type, from the foods and any time words in the description")
    @NotNull MealLog.MealType suggestedMealType,

    @JsonPropertyDescription("One short sentence about assumptions made (portion sizes, cooking style). Empty string if none.")
    @NotNull @Size(max = 500) String notes) {

    public enum Confidence { HIGH, MEDIUM, LOW }

    public record ParsedFood(
        @JsonPropertyDescription("Food name in plain English, e.g. 'Roti' or 'Toor Dal (cooked)'")
        @NotBlank @Size(max = 80) String name,

        @JsonPropertyDescription("Exact name of the matching food in the FitZone database, or empty string if none matches")
        @NotNull @Size(max = 80) String databaseMatch,

        @JsonPropertyDescription("Amount eaten, in 'unit'")
        @PositiveOrZero @DecimalMax("5000") double quantity,

        @JsonPropertyDescription("Unit of quantity: piece, g, ml, bowl, katori, cup, glass, plate, scoop, slice, tbsp or tsp")
        @NotBlank @Size(max = 20) String unit,

        @JsonPropertyDescription("Estimated total weight eaten in grams (ml for drinks)")
        @PositiveOrZero @DecimalMax("5000") double estimatedGrams,

        @JsonPropertyDescription("Total kcal for the amount eaten")
        @PositiveOrZero @DecimalMax("6000") double calories,

        @JsonPropertyDescription("Total protein in grams for the amount eaten")
        @PositiveOrZero @DecimalMax("500") double protein,

        @JsonPropertyDescription("Total carbohydrates in grams for the amount eaten")
        @PositiveOrZero @DecimalMax("800") double carbs,

        @JsonPropertyDescription("Total fat in grams for the amount eaten")
        @PositiveOrZero @DecimalMax("500") double fats,

        @JsonPropertyDescription("How sure you are about the item and portion")
        @NotNull Confidence confidence) {}
}
