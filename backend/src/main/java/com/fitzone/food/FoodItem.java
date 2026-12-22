package com.fitzone.food;

import java.time.Instant;
import java.util.List;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import com.fitzone.common.Macros;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

/**
 * A food in the database: built-in (seeded Indian foods) or custom (saved by the user).
 *
 * <p>Nutrition values are per {@link Basis}: per 100 g (or 100 ml), or per piece.
 *
 * @param aliases       other names used for search and AI matching ("chapati" for Roti)
 * @param servingGrams  grams in one piece (PER_PIECE) or in a typical serving (PER_100G)
 * @param servingLabel  human hint such as "1 katori (150 g)"
 */
@Document("food_items")
public record FoodItem(
    @Id String id,
    @NotBlank @Size(max = 80) @Indexed String name,
    List<@NotBlank @Size(max = 40) String> aliases,
    @NotNull Basis basis,
    @Positive @DecimalMax("2000") Double servingGrams,
    @Size(max = 60) String servingLabel,
    @NotNull @PositiveOrZero @DecimalMax("2000") Double calories,
    @NotNull @PositiveOrZero @DecimalMax("200") Double protein,
    @NotNull @PositiveOrZero @DecimalMax("200") Double carbs,
    @NotNull @PositiveOrZero @DecimalMax("200") Double fats,
    @Size(max = 30) String category,
    Boolean custom,
    Instant createdAt) {

    public enum Basis { PER_100G, PER_PIECE }

    public Macros macros() {
        return new Macros(calories, protein, carbs, fats);
    }

    /** True for foods the user saved (they can be edited and deleted); false for built-in foods. */
    public boolean userCreated() {
        return Boolean.TRUE.equals(custom);
    }

    /**
     * Nutrition for a quantity of this food.
     *
     * @param quantity grams (PER_100G) or pieces (PER_PIECE)
     */
    public Macros macrosFor(double quantity) {
        double factor = basis == Basis.PER_100G ? quantity / 100.0 : quantity;
        return macros().times(factor).rounded();
    }

    /** Copy with server-controlled fields set (id, custom flag, timestamp). */
    public FoodItem asCustom(String newId, Instant now) {
        return new FoodItem(newId, name.trim(), aliases == null ? List.of() : aliases, basis, servingGrams, servingLabel,
            calories, protein, carbs, fats, category == null ? "custom" : category, true, now);
    }
}
