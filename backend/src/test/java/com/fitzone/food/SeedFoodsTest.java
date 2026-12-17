package com.fitzone.food;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.Test;

import tools.jackson.databind.json.JsonMapper;

/** Sanity checks on the built-in food database. */
class SeedFoodsTest {

    private final List<FoodItem> foods = load();

    private static List<FoodItem> load() {
        try {
            return FoodSeeder.readSeedFile(JsonMapper.builder().build());
        } catch (java.io.IOException e) {
            throw new IllegalStateException(e);
        }
    }

    @Test
    void hasExactlyTheChosenFoods() {
        assertThat(foods).extracting(FoodItem::name).containsExactlyInAnyOrder(
            "Poha", "Idli Sambhar", "Upma", "Shevai Upma", "Pav Bhaji", "Puri Bhaji",
            "Overnight Soaked Rice", "Medu Wada", "Plain Dosa", "Murmure Sushila", "Paneer",
            "Boiled Egg", "Egg White", "Omelette (2 eggs)", "Egg Bhurji");
    }

    @Test
    void hasNoMeatOrFish() {
        // Vegetarian plus eggs only.
        foods.forEach(f -> assertThat(String.join(" ", f.name(), String.join(" ", f.aliases())).toLowerCase())
            .as(f.name())
            .doesNotContain("chicken", "mutton", "fish", "meat", "prawn", "keema", "biryani"));
    }

    @Test
    void paneerDefaultsTo200Grams() {
        FoodItem paneer = foods.stream().filter(f -> f.name().equals("Paneer")).findFirst().orElseThrow();
        assertThat(paneer.basis()).isEqualTo(FoodItem.Basis.PER_100G);
        assertThat(paneer.servingGrams()).isEqualTo(200.0);
    }

    @Test
    void servingLabelsFitTheField() {
        foods.forEach(f -> assertThat(f.servingLabel()).as(f.name()).hasSizeLessThanOrEqualTo(60));
    }

    @Test
    void namesAndAliasesAreUnique() {
        Set<String> seen = new HashSet<>();
        for (FoodItem f : foods) {
            assertThat(seen.add(FoodService.normalize(f.name()))).as("duplicate name %s", f.name()).isTrue();
            for (String alias : f.aliases()) {
                assertThat(seen.add(FoodService.normalize(alias))).as("duplicate alias %s", alias).isTrue();
            }
        }
    }

    @Test
    void caloriesRoughlyMatchMacros() {
        // 4 kcal/g protein and carbs, 9 kcal/g fat; fibre and rounding explain small gaps.
        for (FoodItem f : foods) {
            double implied = f.protein() * 4 + f.carbs() * 4 + f.fats() * 9;
            double gap = Math.abs(implied - f.calories());
            assertThat(gap).as("%s: %s kcal vs %s from macros", f.name(), f.calories(), implied)
                .isLessThanOrEqualTo(Math.max(5, f.calories() * 0.15));
        }
    }

    @Test
    void everyFoodHasAServing() {
        foods.forEach(f -> {
            assertThat(f.basis()).as(f.name()).isNotNull();
            assertThat(f.servingGrams()).as(f.name()).isPositive();
            assertThat(f.servingLabel()).as(f.name()).isNotBlank();
        });
    }
}
