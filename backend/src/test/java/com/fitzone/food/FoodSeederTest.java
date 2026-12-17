package com.fitzone.food;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.fitzone.food.FoodItem.Basis;
import com.fitzone.food.FoodSeeder.SyncPlan;

/** The seed file decides which built-in foods exist; custom foods are left alone. */
class FoodSeederTest {

    private static final Instant THEN = Instant.parse("2026-01-01T00:00:00Z");
    private static final Instant NOW = Instant.parse("2026-12-17T00:00:00Z");

    private static FoodItem seed(String name, double servingGrams, double calories) {
        return new FoodItem(null, name, List.of(), Basis.PER_100G, servingGrams, servingGrams + " g",
            calories, 10.0, 10.0, 10.0, "breakfast", null, null);
    }

    private static FoodItem stored(String id, String name, double servingGrams, double calories, boolean custom) {
        return new FoodItem(id, name, List.of(), Basis.PER_100G, servingGrams, servingGrams + " g",
            calories, 10.0, 10.0, 10.0, custom ? "custom" : "breakfast", custom, THEN);
    }

    @Test
    void emptyDatabaseGetsEverySeed() {
        SyncPlan plan = FoodSeeder.plan(List.of(seed("Poha", 150, 158), seed("Upma", 150, 150)), List.of(), NOW);

        assertThat(plan.toDelete()).isEmpty();
        assertThat(plan.toSave()).extracting(FoodItem::name).containsExactly("Poha", "Upma");
        assertThat(plan.toSave()).allSatisfy(f -> {
            assertThat(f.id()).isNull();
            assertThat(f.custom()).isFalse();
            assertThat(f.createdAt()).isEqualTo(NOW);
        });
    }

    @Test
    void unchangedFoodsAreNotRewritten() {
        SyncPlan plan = FoodSeeder.plan(List.of(seed("Poha", 150, 158)),
            List.of(stored("poha-id", "Poha", 150, 158, false)), NOW);

        assertThat(plan.toSave()).isEmpty();
        assertThat(plan.toDelete()).isEmpty();
    }

    @Test
    void changedFoodIsUpdatedInPlace() {
        SyncPlan plan = FoodSeeder.plan(List.of(seed("Paneer", 200, 265)),
            List.of(stored("paneer-id", "paneer", 100, 265, false)), NOW);

        assertThat(plan.toDelete()).isEmpty();
        assertThat(plan.toSave()).singleElement().satisfies(f -> {
            assertThat(f.id()).isEqualTo("paneer-id");
            assertThat(f.name()).isEqualTo("Paneer");
            assertThat(f.servingGrams()).isEqualTo(200.0);
            assertThat(f.createdAt()).isEqualTo(THEN);
        });
    }

    @Test
    void builtInsMissingFromTheFileAreRemoved() {
        FoodItem roti = stored("roti-id", "Roti", 40, 112, false);
        SyncPlan plan = FoodSeeder.plan(List.of(seed("Poha", 150, 158)),
            List.of(roti, stored("poha-id", "Poha", 150, 158, false)), NOW);

        assertThat(plan.toSave()).isEmpty();
        assertThat(plan.toDelete()).containsExactly(roti);
    }

    @Test
    void customFoodsAreNeverTouched() {
        SyncPlan plan = FoodSeeder.plan(List.of(seed("Poha", 150, 158)),
            List.of(stored("mine", "Mom's Thalipeeth", 100, 220, true), stored("mine-2", "Poha", 200, 180, true)), NOW);

        assertThat(plan.toDelete()).isEmpty();
        // The custom "Poha" doesn't stop the built-in one from being added.
        assertThat(plan.toSave()).singleElement().satisfies(f -> {
            assertThat(f.id()).isNull();
            assertThat(f.custom()).isFalse();
        });
    }

    @Test
    void duplicateBuiltInIsRemoved() {
        FoodItem first = stored("a", "Poha", 150, 158, false);
        FoodItem duplicate = stored("b", "POHA", 150, 158, false);
        SyncPlan plan = FoodSeeder.plan(List.of(seed("Poha", 150, 158)), List.of(first, duplicate), NOW);

        assertThat(plan.toSave()).isEmpty();
        assertThat(plan.toDelete()).containsExactly(duplicate);
    }
}
