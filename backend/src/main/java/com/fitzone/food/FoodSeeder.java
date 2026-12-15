package com.fitzone.food;

import java.io.InputStream;
import java.time.Clock;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

/**
 * Loads the built-in Indian food database (resources/seed/foods.json) on startup
 * (triggered by {@link com.fitzone.config.DatabaseInitializer}).
 *
 * <p>Only foods whose name is not in the database yet are inserted, so adding entries
 * to the JSON file later adds them without touching anything the user changed.
 */
@Component
public class FoodSeeder {

    private static final Logger log = LoggerFactory.getLogger(FoodSeeder.class);
    static final String SEED_FILE = "seed/foods.json";

    private final FoodItemRepository repo;
    private final ObjectMapper mapper;
    private final Clock clock;

    public FoodSeeder(FoodItemRepository repo, ObjectMapper mapper, Clock clock) {
        this.repo = repo;
        this.mapper = mapper;
        this.clock = clock;
    }

    /** Called by DatabaseInitializer once MongoDB is reachable. */
    public void seed() throws java.io.IOException {
        List<FoodItem> seeds = readSeedFile(mapper);
        Set<String> existing = repo.findAll().stream()
            .filter(f -> !f.userCreated())
            .map(f -> FoodService.normalize(f.name()))
            .collect(Collectors.toSet());
        List<FoodItem> missing = seeds.stream()
            .filter(f -> !existing.contains(FoodService.normalize(f.name())))
            .map(f -> new FoodItem(null, f.name(), f.aliases(), f.basis(), f.servingGrams(), f.servingLabel(),
                f.calories(), f.protein(), f.carbs(), f.fats(), f.category(), false, clock.instant()))
            .toList();
        if (!missing.isEmpty()) {
            repo.saveAll(missing);
        }
        log.info("Food database ready: {} built-in foods ({} added now)", seeds.size(), missing.size());
    }

    static List<FoodItem> readSeedFile(ObjectMapper mapper) throws java.io.IOException {
        try (InputStream in = new ClassPathResource(SEED_FILE).getInputStream()) {
            return mapper.readValue(in, new TypeReference<List<FoodItem>>() {});
        }
    }
}
