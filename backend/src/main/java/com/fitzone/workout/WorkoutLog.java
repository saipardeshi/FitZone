package com.fitzone.workout;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * One gym session (or a logged rest day).
 *
 * @param bodyParts       muscle groups trained; the dashboard's 3D body lights these up
 * @param durationMinutes total session length
 */
@Document("workout_logs")
public record WorkoutLog(
    @Id String id,
    @NotNull @Indexed LocalDate date,
    @NotEmpty @Size(max = 7) List<@NotNull BodyPart> bodyParts,
    @Size(max = 30) List<@Valid @NotNull ExerciseEntry> exercises,
    @Min(0) @Max(600) Integer durationMinutes,
    @Size(max = 500) String notes,
    Instant createdAt) {

    public enum BodyPart { CHEST, BACK, LEGS, SHOULDERS, ARMS, CORE, CARDIO, REST }

    /** One exercise with its sets, for example Bench Press: 3 x 8 @ 60 kg. */
    public record ExerciseEntry(
        @NotBlank @Size(max = 80) String name,
        @Size(max = 20) List<@Valid @NotNull SetEntry> sets,
        @Size(max = 300) String notes) {}

    /** One set. Weight is optional (bodyweight moves, cardio). */
    public record SetEntry(
        @NotNull @Min(0) @Max(500) Integer reps,
        @DecimalMin("0") @DecimalMax("1000") Double weightKg) {}

    WorkoutLog withServerFields(String newId, Instant created) {
        return new WorkoutLog(newId, date, bodyParts, exercises == null ? List.of() : exercises,
            durationMinutes, notes, created);
    }
}
