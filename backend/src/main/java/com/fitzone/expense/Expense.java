package com.fitzone.expense;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Money spent on fitness, in rupees. Stored as Decimal128 so amounts stay exact.
 */
@Document("expenses")
public record Expense(
    @Id String id,
    @NotNull @Indexed LocalDate date,
    @NotNull @DecimalMin("0.01") @DecimalMax("10000000") @Digits(integer = 8, fraction = 2) BigDecimal amount,
    @NotNull Category category,
    @Size(max = 200) String note,
    Instant createdAt) {

    public enum Category { GYM_FEES, SUPPLEMENTS, PROTEIN_POWDER, FOOD_DIET, GYM_GEAR, OTHER }

    Expense withServerFields(String newId, Instant created) {
        return new Expense(newId, date, amount, category, note, created);
    }
}
