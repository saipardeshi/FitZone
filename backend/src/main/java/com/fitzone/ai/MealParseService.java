package com.fitzone.ai;

import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.springframework.stereotype.Service;

import com.anthropic.models.beta.messages.BetaBase64ImageSource;
import com.anthropic.models.beta.messages.BetaContentBlockParam;
import com.anthropic.models.beta.messages.BetaImageBlockParam;
import com.fitzone.ai.MealGrounding.ParsedMealItem;
import com.fitzone.ai.dto.MealParseResult;
import com.fitzone.common.ApiException;
import com.fitzone.common.Macros;
import com.fitzone.food.FoodItem;
import com.fitzone.food.FoodService;
import com.fitzone.meal.MealLog;

/**
 * AI Meal Logger: "2 roti, dal, 1 bowl rice, 2 eggs" or a food photo -> itemised nutrition.
 * Nothing is saved here; the user reviews and edits the items, then saves them through POST /api/meals.
 */
@Service
public class MealParseService {

    /** Images over this size are rejected before calling the API (the API limit is 5 MB after base64). */
    static final int MAX_IMAGE_BYTES = 3_750_000;

    public record MealParseResponse(List<ParsedMealItem> items, Macros totals, MealLog.MealType suggestedMealType,
                                    String notes, List<String> warnings, MealLog.Source source, String model) {}

    private static final String INSTRUCTIONS = """
        You are the nutrition parser inside FitZone, a fitness app used in India.
        Turn the user's meal description or food photo into individual food items with nutrition for the amount eaten.

        Rules:
        - One item per distinct food. Keep the user's quantities ("2 roti" -> quantity 2, unit piece).
        - If a quantity is missing, assume one typical Indian home serving and say so in notes.
        - Indian portions: 1 bowl or katori of dal, sabzi or curry is about 150 g; 1 bowl of cooked rice about 150 g;
          1 plate of poha, upma or sushila about 150-250 g; 1 glass is about 250 ml.
        - When a food matches the database below, put its exact database name in databaseMatch and use its values
          (per 100 g or per piece as listed) to calculate nutrition. Otherwise set databaseMatch to "" and estimate
          from typical home-style preparation.
        - calories, protein, carbs and fats are totals for the whole amount, not per 100 g.
        - For photos: list each food you can see, estimate portion size from plates, bowls and hands in the image,
          and use LOW or MEDIUM confidence when unsure.
        - Never invent foods that were not mentioned or visible. If there is no food, return an empty items list
          and explain in notes.

        FitZone food database (name | basis | kcal | protein g | carbs g | fats g | typical serving):
        """;

    private final ClaudeClient claude;
    private final FoodService foods;

    public MealParseService(ClaudeClient claude, FoodService foods) {
        this.claude = claude;
        this.foods = foods;
    }

    public MealParseResponse parseText(String text) {
        ClaudeClient.Result<MealParseResult> result = claude.structured("meal-parse", MealParseResult.class,
            systemPrompt(), true,
            b -> b.addUserMessage("Meal description: " + text.trim()));
        return toResponse(result, MealLog.Source.AI_TEXT);
    }

    public MealParseResponse parsePhoto(byte[] image, String note) {
        BetaBase64ImageSource.MediaType mediaType = detectImageType(image);
        if (mediaType == null) {
            throw ApiException.badRequest("Please upload a JPEG, PNG, WebP or GIF photo.");
        }
        if (image.length > MAX_IMAGE_BYTES) {
            throw ApiException.badRequest("Photo is too large. Please use an image under 3.5 MB.");
        }
        String prompt = "Identify the food in this photo and estimate the portions eaten."
            + (note != null && !note.isBlank() ? " The user adds: " + note.trim() : "");

        List<BetaContentBlockParam> content = List.of(
            BetaContentBlockParam.ofImage(BetaImageBlockParam.builder()
                .source(BetaBase64ImageSource.builder()
                    .mediaType(mediaType)
                    .data(Base64.getEncoder().encodeToString(image))
                    .build())
                .build()),
            BetaContentBlockParam.ofText(prompt));

        ClaudeClient.Result<MealParseResult> result = claude.structured("meal-photo", MealParseResult.class,
            systemPrompt(), true, b -> b.addUserMessageOfContentBlockParams(content));
        return toResponse(result, MealLog.Source.AI_PHOTO);
    }

    private MealParseResponse toResponse(ClaudeClient.Result<MealParseResult> result, MealLog.Source source) {
        MealParseResult parsed = result.value();
        Map<String, FoodItem> index = foods.nameIndex();
        List<ParsedMealItem> items = MealGrounding.ground(parsed.items(), index);

        Macros totals = items.stream()
            .map(i -> new Macros(i.calories(), i.protein(), i.carbs(), i.fats()))
            .reduce(Macros.ZERO, Macros::plus)
            .rounded();

        List<String> warnings = new ArrayList<>();
        if (items.isEmpty()) {
            warnings.add("No food found. Try describing the meal in more detail.");
        }
        items.stream().map(ParsedMealItem::warning).filter(Objects::nonNull).forEach(warnings::add);
        long lowConfidence = items.stream().filter(i -> i.confidence() == MealParseResult.Confidence.LOW).count();
        if (lowConfidence > 0) {
            warnings.add(lowConfidence + " item(s) have low confidence. Check the portions before saving.");
        }
        return new MealParseResponse(items, totals, parsed.suggestedMealType(), parsed.notes(), warnings, source,
            result.model());
    }

    /** Instructions plus the food database (built-in and custom foods) so numbers match what the app uses. */
    private String systemPrompt() {
        StringBuilder sb = new StringBuilder(INSTRUCTIONS);
        for (FoodItem f : foods.all()) {
            String basis = f.basis() == FoodItem.Basis.PER_100G ? "per 100 g"
                : "per piece" + (f.servingGrams() != null ? " (" + AiContextBuilder.d1(f.servingGrams()) + " g)" : "");
            sb.append(f.name()).append(" | ").append(basis).append(" | ")
                .append(AiContextBuilder.d1(f.calories())).append(" | ").append(AiContextBuilder.d1(f.protein())).append(" | ")
                .append(AiContextBuilder.d1(f.carbs())).append(" | ").append(AiContextBuilder.d1(f.fats())).append(" | ")
                .append(f.servingLabel() == null ? "-" : f.servingLabel()).append('\n');
        }
        return sb.toString();
    }

    /** Checks the file's magic bytes rather than trusting the browser's content type. */
    static BetaBase64ImageSource.MediaType detectImageType(byte[] b) {
        if (b == null || b.length < 12) return null;
        if ((b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return BetaBase64ImageSource.MediaType.IMAGE_JPEG;
        }
        if ((b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') {
            return BetaBase64ImageSource.MediaType.IMAGE_PNG;
        }
        if (b[0] == 'G' && b[1] == 'I' && b[2] == 'F' && b[3] == '8') {
            return BetaBase64ImageSource.MediaType.IMAGE_GIF;
        }
        if (b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F' && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
            return BetaBase64ImageSource.MediaType.IMAGE_WEBP;
        }
        return null;
    }
}
