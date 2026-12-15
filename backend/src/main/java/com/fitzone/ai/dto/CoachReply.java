package com.fitzone.ai.dto;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonPropertyDescription;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** AI Coach chat answer (schema sent to the API). */
public record CoachReply(
    @JsonPropertyDescription("Your reply to the user. Friendly and specific, using their numbers. Under 120 words. Plain text, no markdown.")
    @NotBlank @Size(max = 3000) String reply,

    @JsonPropertyDescription("0 to 3 concrete next steps the app shows as cards. Empty list if none fit.")
    @NotNull @Size(max = 5) List<@Valid @NotNull Action> actions,

    @JsonPropertyDescription("Main topic of this reply")
    @NotNull Focus focus) {

    public enum Focus { PROTEIN, CALORIES, CARBS, FATS, WORKOUT, RECOVERY, HYDRATION, BUDGET, GENERAL }

    public record Action(
        @JsonPropertyDescription("Short title, e.g. 'Add 200 g paneer at dinner'")
        @NotBlank @Size(max = 100) String title,

        @JsonPropertyDescription("One sentence with the why and the numbers, e.g. '+37 g protein, 530 kcal'")
        @NotBlank @Size(max = 400) String detail) {}
}
