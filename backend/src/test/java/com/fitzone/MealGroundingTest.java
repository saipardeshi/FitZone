package com.fitzone;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

import com.fitzone.ai.MealGrounding;
import com.fitzone.ai.MealGrounding.ItemSource;
import com.fitzone.ai.MealGrounding.ParsedMealItem;
import com.fitzone.ai.dto.MealParseResult.Confidence;
import com.fitzone.ai.dto.MealParseResult.ParsedFood;
import com.fitzone.food.FoodItem;
import com.fitzone.food.FoodItem.Basis;

class MealGroundingTest {

    private static final FoodItem ROTI = new FoodItem("roti-id", "Roti", List.of("chapati"), Basis.PER_PIECE, 40.0,
        "1 roti", 112.0, 3.5, 18.5, 2.8, "breads", false, null);
    private static final FoodItem DAL = new FoodItem("dal-id", "Toor Dal (cooked)", List.of("dal"), Basis.PER_100G, 150.0,
        "1 katori", 116.0, 6.5, 15.0, 3.3, "dals", false, null);

    private static final Map<String, FoodItem> INDEX = Map.of(
        "roti", ROTI, "chapati", ROTI, "toor dal (cooked)", DAL, "dal", DAL);

    private static ParsedFood food(String name, String match, double qty, String unit, double grams,
                                   double kcal, double p, double c, double f) {
        return new ParsedFood(name, match, qty, unit, grams, kcal, p, c, f, Confidence.HIGH);
    }

    @Test
    void perPieceFoodUsesDatabaseValuesTimesCount() {
        ParsedMealItem item = MealGrounding.ground(
            List.of(food("Chapati", "Roti", 2, "piece", 80, 999, 1, 1, 1)), INDEX).getFirst();
        assertThat(item.source()).isEqualTo(ItemSource.DATABASE);
        assertThat(item.foodItemId()).isEqualTo("roti-id");
        assertThat(item.calories()).isEqualTo(224);
        assertThat(item.protein()).isEqualTo(7.0);
    }

    @Test
    void perPieceFoodInAnotherUnitIsConvertedThroughGrams() {
        // "1 plate roti" estimated at 120 g = 3 rotis of 40 g, not 1
        ParsedMealItem item = MealGrounding.ground(
            List.of(food("Roti", "Roti", 1, "plate", 120, 0, 0, 0, 0)), INDEX).getFirst();
        assertThat(item.source()).isEqualTo(ItemSource.DATABASE);
        assertThat(item.calories()).isEqualTo(336);
        // Without a gram estimate, fall back to counting pieces
        ParsedMealItem noGrams = MealGrounding.ground(
            List.of(food("Roti", "Roti", 2, "plate", 0, 0, 0, 0, 0)), INDEX).getFirst();
        assertThat(noGrams.calories()).isEqualTo(224);
    }

    @Test
    void per100gFoodUsesEstimatedGramsForBowls() {
        ParsedMealItem item = MealGrounding.ground(
            List.of(food("Dal", "", 1, "bowl", 150, 0, 0, 0, 0)), INDEX).getFirst();
        assertThat(item.source()).isEqualTo(ItemSource.DATABASE);
        assertThat(item.calories()).isEqualTo(174); // 116 * 1.5
        assertThat(item.protein()).isEqualTo(9.8);
    }

    @Test
    void unknownFoodKeepsAiEstimateAndFlagsInconsistentNumbers() {
        List<ParsedMealItem> items = MealGrounding.ground(List.of(
            food("Masala Oats", "", 1, "bowl", 200, 250, 8, 40, 6),   // 8*4+40*4+6*9 = 246: consistent
            food("Mystery Ladoo", "", 1, "piece", 40, 500, 2, 10, 2)  // implies 66 kcal: flagged
        ), INDEX);
        assertThat(items.get(0).source()).isEqualTo(ItemSource.AI_ESTIMATE);
        assertThat(items.get(0).warning()).isNull();
        assertThat(items.get(1).warning()).contains("don't match");
    }

    @Test
    void blankDatabaseMatchDoesNotMatchEmptyKeyInIndex() {
        Map<String, FoodItem> indexWithBlankKey = Map.of("", ROTI, "roti", ROTI);
        ParsedMealItem item = MealGrounding.ground(
            List.of(food("Masala Oats", "", 1, "bowl", 200, 250, 8, 40, 6)),
            indexWithBlankKey).getFirst();

        assertThat(item.source()).isEqualTo(ItemSource.AI_ESTIMATE);
        assertThat(item.foodItemId()).isNull();
        assertThat(item.name()).isEqualTo("Masala Oats");
        assertThat(item.calories()).isEqualTo(250);
    }
}
