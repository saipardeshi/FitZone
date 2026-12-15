package com.fitzone.weight;

import java.time.Instant;
import java.time.LocalDate;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

/**
 * One weigh-in per day, for the weight-trend chart. Saving the newest weigh-in
 * also updates the profile weight, which recalculates daily targets.
 */
@Document("weight_logs")
public record WeightLog(
    @Id String id,
    @Indexed(unique = true) LocalDate date,
    double weightKg,
    Instant createdAt) {}
