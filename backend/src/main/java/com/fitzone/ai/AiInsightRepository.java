package com.fitzone.ai;

import java.time.LocalDate;
import java.util.Optional;

import org.springframework.data.mongodb.repository.MongoRepository;

public interface AiInsightRepository extends MongoRepository<AiInsight, String> {

    Optional<AiInsight> findByTypeAndDate(AiInsight.Type type, LocalDate date);
}
