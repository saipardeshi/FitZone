package com.fitzone.config;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.IndexOperations;
import org.springframework.data.mongodb.core.index.IndexResolver;
import org.springframework.data.mongodb.core.index.MongoPersistentEntityIndexResolver;
import org.springframework.data.mongodb.core.mapping.MongoMappingContext;
import org.springframework.stereotype.Component;

import com.fitzone.ai.AiInsight;
import com.fitzone.expense.Expense;
import com.fitzone.food.FoodItem;
import com.fitzone.food.FoodSeeder;
import com.fitzone.meal.MealLog;
import com.fitzone.profile.Profile;
import com.fitzone.weight.WeightLog;
import com.fitzone.workout.WorkoutLog;

/**
 * After startup: creates the MongoDB indexes declared on the documents, then seeds the food database.
 *
 * <p>This runs after the web server is up (instead of during startup) so the API still starts
 * when MongoDB is down: /api/health answers, data endpoints return a clear 503, and the log
 * says what to fix.
 */
@Component
public class DatabaseInitializer {

    private static final Logger log = LoggerFactory.getLogger(DatabaseInitializer.class);

    private static final List<Class<?>> DOCUMENTS = List.of(
        Profile.class, FoodItem.class, MealLog.class, WorkoutLog.class, Expense.class, WeightLog.class, AiInsight.class);

    private final MongoTemplate mongo;
    private final MongoMappingContext mappingContext;
    private final FoodSeeder foodSeeder;

    public DatabaseInitializer(MongoTemplate mongo, MongoMappingContext mappingContext, FoodSeeder foodSeeder) {
        this.mongo = mongo;
        this.mappingContext = mappingContext;
        this.foodSeeder = foodSeeder;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void initialize() {
        try {
            IndexResolver resolver = new MongoPersistentEntityIndexResolver(mappingContext);
            for (Class<?> type : DOCUMENTS) {
                IndexOperations ops = mongo.indexOps(type);
                resolver.resolveIndexFor(type).forEach(ops::createIndex);
            }
            foodSeeder.seed();
        } catch (Exception e) {
            log.error("""

                ==============================================================
                 MongoDB is not reachable ({}).
                 Start MongoDB, then restart the backend.
                 Connection string: MONGODB_URI (default mongodb://localhost:27017/fitzone)
                ==============================================================""", e.getClass().getSimpleName());
        }
    }
}
