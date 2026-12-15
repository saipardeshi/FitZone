package com.fitzone.ai.dto;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonPropertyDescription;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** AI weekly review (schema sent to the API). */
public record WeeklyInsight(
    @JsonPropertyDescription("Punchy one-line verdict on the week, under 12 words")
    @NotBlank @Size(max = 150) String headline,

    @JsonPropertyDescription("2-4 sentence summary of the week's progress with key numbers")
    @NotBlank @Size(max = 1500) String summary,

    @JsonPropertyDescription("1-4 specific things done well, each with a number where possible")
    @NotNull @Size(max = 6) List<@NotBlank @Size(max = 300) String> wins,

    @JsonPropertyDescription("1-4 specific mistakes or misses, each with a number where possible")
    @NotNull @Size(max = 6) List<@NotBlank @Size(max = 300) String> mistakes,

    @JsonPropertyDescription("3-5 concrete actions for next week, Indian-food friendly")
    @NotNull @Size(max = 6) List<@NotBlank @Size(max = 300) String> nextWeekTips,

    @JsonPropertyDescription("Consistency score from 0 to 100: logging, calorie and protein adherence, training frequency")
    @Min(0) @Max(100) int score) {}
