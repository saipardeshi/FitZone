package com.fitzone;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import com.anthropic.models.beta.AnthropicBeta;
import com.anthropic.models.beta.messages.BetaOutputConfig;
import com.anthropic.models.beta.messages.MessageCreateParams;
import com.anthropic.models.beta.messages.StructuredOutputConfig;
import com.fitzone.ai.dto.CoachReply;
import com.fitzone.ai.dto.MealParseResult;
import com.fitzone.ai.dto.WeeklyInsight;
import com.fitzone.ai.dto.WorkoutSuggestion;

/**
 * Offline checks of the AI request setup: no API call is made.
 * The SDK derives a JSON schema from each response record and validates it locally
 * against what structured outputs support, so a bad record type fails here, not in production.
 */
class AiSchemaTest {

    @ParameterizedTest
    @ValueSource(classes = {MealParseResult.class, CoachReply.class, WeeklyInsight.class, WorkoutSuggestion.class})
    void responseRecordsProduceValidStructuredOutputSchemas(Class<?> type) {
        build(type);
    }

    private static <T> void build(Class<T> type) {
        StructuredOutputConfig<T> output = StructuredOutputConfig.<T>builder()
            .format(type)
            .effort(BetaOutputConfig.Effort.MEDIUM)
            .build();
        var params = MessageCreateParams.builder()
            .model("claude-opus-5-5")
            .maxTokens(16000)
            .system("test")
            .outputConfig(output)
            .addBeta(AnthropicBeta.SERVER_SIDE_FALLBACK_2026_07_01)
            .fallbacksDefault()
            .addUserMessage("hello")
            .build();
        String schema = output.format().orElseThrow()._schema().toString();
        assertThat(schema).contains("properties");
        assertThat(params.rawParams().model().asString()).isEqualTo("claude-opus-5-5");
    }

    @Test
    void mealSchemaCarriesEnumsAndDescriptions() {
        String schema = StructuredOutputConfig.<MealParseResult>builder().format(MealParseResult.class).build()
            .format().orElseThrow()._schema().toString();
        assertThat(schema).contains("BREAKFAST", "databaseMatch", "Exact name of the matching food");
    }
}
