package com.fitzone.workout;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;

import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

import com.fitzone.common.ApiException;
import com.fitzone.common.DateRange;
import com.fitzone.workout.WorkoutLog.ExerciseEntry;

/**
 * Workout CRUD plus "what did I do last time" lookups for the logging screen.
 */
@Service
public class WorkoutService {

    /** The last time an exercise was done, shown next to the input fields. */
    public record PreviousExercise(LocalDate date, ExerciseEntry exercise) {}

    private final WorkoutLogRepository repo;
    private final MongoTemplate mongo;
    private final Clock clock;

    public WorkoutService(WorkoutLogRepository repo, MongoTemplate mongo, Clock clock) {
        this.repo = repo;
        this.mongo = mongo;
        this.clock = clock;
    }

    public List<WorkoutLog> list(DateRange range) {
        return repo.findInRange(range.from(), range.to());
    }

    public WorkoutLog get(String id) {
        return repo.findById(id).orElseThrow(() -> ApiException.notFound("Workout"));
    }

    public WorkoutLog create(WorkoutLog w) {
        return repo.save(w.withServerFields(null, clock.instant()));
    }

    public WorkoutLog update(String id, WorkoutLog w) {
        WorkoutLog existing = get(id);
        return repo.save(w.withServerFields(id, existing.createdAt()));
    }

    public void delete(String id) {
        if (!repo.existsById(id)) {
            throw ApiException.notFound("Workout");
        }
        repo.deleteById(id);
    }

    /**
     * The most recent session before {@code before} that included this exercise (name match ignores case).
     */
    public Optional<PreviousExercise> previous(String exerciseName, LocalDate before) {
        Pattern exact = Pattern.compile("^" + Pattern.quote(exerciseName.trim()) + "$", Pattern.CASE_INSENSITIVE);
        Query q = new Query(Criteria.where("exercises.name").regex(exact).and("date").lt(before))
            .with(Sort.by(Sort.Direction.DESC, "date", "createdAt"))
            .limit(1);
        return Optional.ofNullable(mongo.findOne(q, WorkoutLog.class)).flatMap(w -> w.exercises().stream()
            .filter(e -> e.name().trim().equalsIgnoreCase(exerciseName.trim()))
            .findFirst()
            .map(e -> new PreviousExercise(w.date(), e)));
    }

    /** Every exercise name used so far, for autocomplete. */
    public List<String> exerciseNames() {
        return mongo.getCollection("workout_logs").distinct("exercises.name", String.class)
            .into(new java.util.ArrayList<>()).stream()
            .filter(n -> n != null && !n.isBlank())
            .sorted(String.CASE_INSENSITIVE_ORDER)
            .toList();
    }

    public List<WorkoutLog> recentBefore(LocalDate before) {
        return repo.findTop15ByDateLessThanOrderByDateDesc(before);
    }

    public long count() {
        return repo.count();
    }
}
