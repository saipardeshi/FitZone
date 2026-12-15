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
    void hasTheCommonIndianStaples() {
        assertThat(foods).hasSizeGreaterThan(60);
        assertThat(foods).extracting(FoodItem::name)
            .contains("Roti", "White Rice (cooked)", "Toor Dal (cooked)", "Paneer", "Boiled Egg",
                "Chicken Breast (cooked)", "Banana", "Whey Protein");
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
