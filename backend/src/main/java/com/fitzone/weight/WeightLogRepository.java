package com.fitzone.weight;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

public interface WeightLogRepository extends MongoRepository<WeightLog, String> {

    @Query(value = "{ 'date': { $gte: ?0, $lte: ?1 } }", sort = "{ 'date': 1 }")
    List<WeightLog> findInRange(LocalDate from, LocalDate to);

    Optional<WeightLog> findByDate(LocalDate date);

    Optional<WeightLog> findFirstByOrderByDateDesc();

    void deleteByDate(LocalDate date);
}
