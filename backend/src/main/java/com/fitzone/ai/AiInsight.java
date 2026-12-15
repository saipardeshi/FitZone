package com.fitzone.ai;

import java.time.Instant;
import java.time.LocalDate;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

import com.fitzone.ai.dto.WeeklyInsight;
import com.fitzone.ai.dto.WorkoutSuggestion;

/**
 * A saved AI result, so opening the Reports or Workout screen again doesn't pay for a new AI call.
 * One per type and date; "Regenerate" in the UI replaces it.
 *
 * @param date     WEEKLY_INSIGHT: last day of the reviewed week. WORKOUT_SUGGESTION: the day being planned.
 * @param weekly   set when type is WEEKLY_INSIGHT
 * @param workout  set when type is WORKOUT_SUGGESTION
 */
@Document("ai_insights")
@CompoundIndex(name = "type_date", def = "{ 'type': 1, 'date': 1 }", unique = true)
public record AiInsight(
    @Id String id,
    Type type,
    LocalDate date,
    WeeklyInsight weekly,
    WorkoutSuggestion workout,
    String model,
    Instant createdAt) {

    public enum Type { WEEKLY_INSIGHT, WORKOUT_SUGGESTION }
}
