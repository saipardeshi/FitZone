package com.fitzone.meal;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

public interface MealLogRepository extends MongoRepository<MealLog, String> {

    /** Inclusive date range, oldest first. Dates are stored as "YYYY-MM-DD" strings (see MongoConfig). */
    @Query(value = "{ 'date': { $gte: ?0, $lte: ?1 } }", sort = "{ 'date': 1, 'createdAt': 1 }")
    List<MealLog> findInRange(LocalDate from, LocalDate to);

    long countBySource(MealLog.Source source);
}
