package com.fitzone.workout;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.fitzone.common.DateRange;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * GET    /api/workouts?date=... | ?from=...&to=...
 * GET    /api/workouts/{id}
 * POST   /api/workouts
 * PUT    /api/workouts/{id}
 * DELETE /api/workouts/{id}
 * GET    /api/workouts/previous?exercise=Bench%20Press&before=2026-12-15   last session's sets (204 if none)
 * GET    /api/workouts/exercise-names                                    autocomplete list
 */
@RestController
@RequestMapping("/api/workouts")
@Validated
public class WorkoutController {

    private final WorkoutService service;
    private final Clock clock;

    public WorkoutController(WorkoutService service, Clock clock) {
        this.service = service;
        this.clock = clock;
    }

    @GetMapping
    public List<WorkoutLog> list(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                 @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                 @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return service.list(DateRange.resolve(date, from, to, LocalDate.now(clock)));
    }

    @GetMapping("/previous")
    public ResponseEntity<WorkoutService.PreviousExercise> previous(
            @RequestParam @NotBlank @Size(max = 80) String exercise,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate before) {
        LocalDate cutoff = before != null ? before : LocalDate.now(clock).plusDays(1);
        return service.previous(exercise, cutoff)
            .map(ResponseEntity::ok)
            .orElse(ResponseEntity.noContent().build());
    }

    @GetMapping("/exercise-names")
    public List<String> exerciseNames() {
        return service.exerciseNames();
    }

    @GetMapping("/{id}")
    public WorkoutLog get(@PathVariable String id) {
        return service.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public WorkoutLog create(@Valid @RequestBody WorkoutLog workout) {
        return service.create(workout);
    }

    @PutMapping("/{id}")
    public WorkoutLog update(@PathVariable String id, @Valid @RequestBody WorkoutLog workout) {
        return service.update(id, workout);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String id) {
        service.delete(id);
    }
}
