package com.fitzone.ai;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;

import com.fitzone.ai.dto.MealParseResult;
import com.fitzone.ai.dto.MealParseResult.ParsedFood;
import com.fitzone.common.Macros;
import com.fitzone.food.FoodItem;
import com.fitzone.food.FoodService;

/**
 * Post-processing of the AI meal parse, done in plain Java so it is predictable and testable.
 *
 * <ol>
 *   <li>If an item matches a food in our database, its nutrition is recalculated from the database
 *       (the AI only decides what was eaten and how much). Same food, same numbers, every time.</li>
 *   <li>Otherwise the AI estimate is kept, and flagged if calories and macros don't add up.</li>
 * </ol>
 */
public final class MealGrounding {

    /** Units that mean "quantity is already in grams (or ml)". */
    private static final Set<String> GRAM_UNITS = Set.of("g", "gm", "gms", "gram", "grams", "ml");

    public enum ItemSource { DATABASE, AI_ESTIMATE }

    /** One reviewed item, ready to edit in the UI and save as a meal item. */
    public record ParsedMealItem(String foodItemId, String name, double quantity, String unit, Double grams,
                                 double calories, double protein, double carbs, double fats,
                                 MealParseResult.Confidence confidence, ItemSource source, String warning) {}

    private MealGrounding() {}

    public static List<ParsedMealItem> ground(List<ParsedFood> items, Map<String, FoodItem> foodIndex) {
        List<ParsedMealItem> out = new ArrayList<>();
        for (ParsedFood p : items) {
            FoodItem match = findMatch(p, foodIndex);
            Macros fromDb = match == null ? null : databaseMacros(match, p);
            double quantity = p.quantity() > 0 ? p.quantity() : 1; // "some dal" -> one serving
            Double grams = p.estimatedGrams() > 0 ? p.estimatedGrams() : null;

            if (fromDb != null) {
                out.add(new ParsedMealItem(match.id(), match.name(), quantity, p.unit(), grams,
                    fromDb.calories(), fromDb.protein(), fromDb.carbs(), fromDb.fats(),
                    p.confidence(), ItemSource.DATABASE, null));
            } else {
                Macros ai = new Macros(p.calories(), p.protein(), p.carbs(), p.fats()).rounded();
                out.add(new ParsedMealItem(null, p.name(), quantity, p.unit(), grams,
                    ai.calories(), ai.protein(), ai.carbs(), ai.fats(),
                    p.confidence(), ItemSource.AI_ESTIMATE, energyWarning(ai)));
            }
        }
        return out;
    }

    static FoodItem findMatch(ParsedFood p, Map<String, FoodItem> index) {
        FoodItem byMatch = index.get(FoodService.normalize(p.databaseMatch()));
        return byMatch != null ? byMatch : index.get(FoodService.normalize(p.name()));
    }

    /**
     * Nutrition from the database for the amount the AI identified, or null if the amount can't be
     * converted (then the AI estimate is used instead).
     */
    static Macros databaseMacros(FoodItem food, ParsedFood p) {
        boolean inGrams = GRAM_UNITS.contains(FoodService.normalize(p.unit()));
        double grams = inGrams ? p.quantity() : p.estimatedGrams();
        double quantity = p.quantity() > 0 ? p.quantity() : 1;

        if (food.basis() == FoodItem.Basis.PER_100G) {
            return grams > 0 ? food.macrosFor(grams) : null;
        }
        // PER_PIECE: one "piece" is one serving (a roti, an egg, a scoop, a cup of chai).
        if (inGrams) {
            Double pieceGrams = food.servingGrams();
            return pieceGrams != null && pieceGrams > 0 && grams > 0 ? food.macrosFor(grams / pieceGrams) : null;
        }
        return food.macrosFor(quantity);
    }

    /** Protein and carbs give 4 kcal/g, fat 9 kcal/g; a big gap means the AI numbers are inconsistent. */
    static String energyWarning(Macros m) {
        double implied = m.caloriesFromMacros();
        double gap = Math.abs(m.calories() - implied);
        if (gap > Math.max(40, m.calories() * 0.25)) {
            return "Calories (%d) and macros (~%d kcal) don't match. Please check this item."
                .formatted(Math.round(m.calories()), Math.round(implied));
        }
        return null;
    }
}
