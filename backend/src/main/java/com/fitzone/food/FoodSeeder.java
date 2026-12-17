package com.fitzone.food;

import java.io.InputStream;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

/**
 * Keeps the built-in food database in step with resources/seed/foods.json on startup
 * (triggered by {@link com.fitzone.config.DatabaseInitializer}).
 *
 * <p>The file is the source of truth for built-in foods: new entries are added, changed ones are
 * updated (keeping their id), and built-in foods no longer in the file are removed. Custom foods
 * the user saved are never touched. Saved meals keep their own nutrition numbers, so removing a
 * food from the list does not change past meals.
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

    /** What to write so the built-in foods in the database match the seed file. */
    record SyncPlan(List<FoodItem> toSave, List<FoodItem> toDelete) {}

    /** Called by DatabaseInitializer once MongoDB is reachable. */
    public void seed() throws java.io.IOException {
        List<FoodItem> seeds = readSeedFile(mapper);
        SyncPlan plan = plan(seeds, repo.findAll(), clock.instant());
        if (!plan.toDelete().isEmpty()) {
            repo.deleteAll(plan.toDelete());
        }
        if (!plan.toSave().isEmpty()) {
            repo.saveAll(plan.toSave());
        }
        log.info("Food database ready: {} built-in foods ({} added or updated, {} removed)",
            seeds.size(), plan.toSave().size(), plan.toDelete().size());
    }

    /**
     * Compares the seed file with what is stored. Built-in foods are matched by name
     * (case and spacing ignored); custom foods are left out of the comparison entirely.
     */
    static SyncPlan plan(List<FoodItem> seeds, List<FoodItem> stored, Instant now) {
        Map<String, FoodItem> builtIns = new HashMap<>();
        List<FoodItem> toDelete = new ArrayList<>();
        for (FoodItem food : stored) {
            if (food.userCreated()) {
                continue;
            }
            if (builtIns.putIfAbsent(FoodService.normalize(food.name()), food) != null) {
                toDelete.add(food); // a second built-in with the same name
            }
        }

        List<FoodItem> toSave = new ArrayList<>();
        Set<String> seedNames = new HashSet<>();
        for (FoodItem seed : seeds) {
            String key = FoodService.normalize(seed.name());
            seedNames.add(key);
            FoodItem current = builtIns.get(key);
            FoodItem wanted = new FoodItem(
                current == null ? null : current.id(),
                seed.name(), seed.aliases() == null ? List.of() : seed.aliases(), seed.basis(),
                seed.servingGrams(), seed.servingLabel(),
                seed.calories(), seed.protein(), seed.carbs(), seed.fats(), seed.category(),
                false, current == null ? now : current.createdAt());
            if (!wanted.equals(current)) {
                toSave.add(wanted);
            }
        }

        builtIns.forEach((key, food) -> {
            if (!seedNames.contains(key)) {
                toDelete.add(food);
            }
        });
        return new SyncPlan(toSave, toDelete);
    }

    static List<FoodItem> readSeedFile(ObjectMapper mapper) throws java.io.IOException {
        try (InputStream in = new ClassPathResource(SEED_FILE).getInputStream()) {
            return mapper.readValue(in, new TypeReference<List<FoodItem>>() {});
        }
    }
}
