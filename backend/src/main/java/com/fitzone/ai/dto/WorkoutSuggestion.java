package com.fitzone.ai.dto;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonPropertyDescription;
import com.fitzone.workout.WorkoutLog.BodyPart;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** AI plan for the next session (schema sent to the API). */
public record WorkoutSuggestion(
    @JsonPropertyDescription("Session name, e.g. 'Pull Day: Back & Biceps' or 'Active Recovery'")
    @NotBlank @Size(max = 80) String title,

    @JsonPropertyDescription("Muscle groups to train. Use REST alone for a rest day.")
    @NotEmpty @Size(max = 7) List<@NotNull BodyPart> bodyParts,

    @NotNull Intensity intensity,

    @JsonPropertyDescription("Why this split today, citing recent sessions and recovery (2-3 sentences)")
    @NotBlank @Size(max = 800) String reason,

    @JsonPropertyDescription("4-7 exercises in order. Empty list for a full rest day.")
    @NotNull @Size(max = 10) List<@Valid @NotNull SuggestedExercise> exercises,

    @JsonPropertyDescription("Estimated session length in minutes (0 for rest)")
    @Min(0) @Max(240) int estimatedMinutes,

    @JsonPropertyDescription("One tip on recovery, sleep or nutrition for this session. Empty string if none.")
    @NotNull @Size(max = 400) String recoveryNote) {

    public enum Intensity { REST, LIGHT, MODERATE, HARD }

    public record SuggestedExercise(
        @NotBlank @Size(max = 80) String name,

        @JsonPropertyDescription("Number of working sets (1-6)")
        @Min(1) @Max(10) int sets,

        @JsonPropertyDescription("Rep range such as '8-10', or a time such as '30 s'")
        @NotBlank @Size(max = 20) String reps,

        @JsonPropertyDescription("Load or form cue, e.g. 'Try 62.5 kg (last: 60 kg x 8)'. Empty string if none.")
        @NotNull @Size(max = 200) String tip) {}
}
