package com.fitzone.workout;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

public interface WorkoutLogRepository extends MongoRepository<WorkoutLog, String> {

    @Query(value = "{ 'date': { $gte: ?0, $lte: ?1 } }", sort = "{ 'date': 1, 'createdAt': 1 }")
    List<WorkoutLog> findInRange(LocalDate from, LocalDate to);

    /** Most recent sessions strictly before a date (newest first). */
    List<WorkoutLog> findTop15ByDateLessThanOrderByDateDesc(LocalDate before);
}
