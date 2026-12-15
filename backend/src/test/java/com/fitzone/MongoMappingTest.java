package com.fitzone;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import org.bson.Document;
import org.bson.types.Decimal128;
import org.junit.jupiter.api.Test;
import org.springframework.data.mongodb.core.convert.MappingMongoConverter;
import org.springframework.data.mongodb.core.convert.MongoCustomConversions;
import org.springframework.data.mongodb.core.convert.NoOpDbRefResolver;
import org.springframework.data.mongodb.core.convert.QueryMapper;
import org.springframework.data.mongodb.core.mapping.MongoMappingContext;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;

import com.fitzone.ai.AiInsight;
import com.fitzone.ai.dto.WorkoutSuggestion;
import com.fitzone.config.MongoConfig;
import com.fitzone.expense.Expense;
import com.fitzone.meal.MealLog;
import com.fitzone.meal.MealLog.MealItem;
import com.fitzone.profile.Profile;
import com.fitzone.workout.WorkoutLog.BodyPart;

/**
 * Checks how documents are written to and read from MongoDB, without needing a database:
 * dates as "YYYY-MM-DD" strings, rupees as Decimal128, records round-tripping intact.
 */
class MongoMappingTest {

    private static final LocalDate DAY = LocalDate.of(2026, 12, 15);

    private final MongoMappingContext context = new MongoMappingContext();
    private final MappingMongoConverter converter;

    MongoMappingTest() {
        MongoCustomConversions conversions = new MongoConfig().mongoCustomConversions();
        context.setSimpleTypeHolder(conversions.getSimpleTypeHolder());
        context.afterPropertiesSet();
        converter = new MappingMongoConverter(NoOpDbRefResolver.INSTANCE, context);
        converter.setCustomConversions(conversions);
        converter.afterPropertiesSet();
    }

    private Document write(Object entity) {
        Document doc = new Document();
        converter.write(entity, doc);
        return doc;
    }

    @Test
    void expenseStoresDateAsStringAndAmountAsDecimal128() {
        Expense e = new Expense(null, DAY, new BigDecimal("1499.50"), Expense.Category.PROTEIN_POWDER, "whey", Instant.now());
        Document doc = write(e);
        assertThat(doc.get("date")).isEqualTo("2026-12-15");
        assertThat(doc.get("amount")).isInstanceOf(Decimal128.class);

        Expense back = converter.read(Expense.class, doc);
        assertThat(back.date()).isEqualTo(DAY);
        assertThat(back.amount()).isEqualByComparingTo("1499.50");
        assertThat(back.category()).isEqualTo(Expense.Category.PROTEIN_POWDER);
    }

    @Test
    void mealRoundTripsAndComputedTotalsAreNotStored() {
        MealLog meal = new MealLog(null, DAY, MealLog.MealType.LUNCH,
            List.of(new MealItem(null, "Roti", 2.0, "piece", 80.0, 224.0, 7.0, 37.0, 5.6)),
            null, MealLog.Source.AI_TEXT, Instant.now());
        Document doc = write(meal);
        assertThat(doc).doesNotContainKey("totals");
        assertThat(doc.get("date")).isEqualTo("2026-12-15");

        MealLog back = converter.read(MealLog.class, doc);
        assertThat(back.items()).hasSize(1);
        assertThat(back.getTotals().calories()).isEqualTo(224);
        assertThat(back.source()).isEqualTo(MealLog.Source.AI_TEXT);
    }

    @Test
    void savedAiInsightKeepsNestedRecordsAndEnums() {
        WorkoutSuggestion plan = new WorkoutSuggestion("Pull Day", List.of(BodyPart.BACK, BodyPart.ARMS),
            WorkoutSuggestion.Intensity.HARD, "Back rested 3 days",
            List.of(new WorkoutSuggestion.SuggestedExercise("Lat Pulldown", 3, "8-10", "Try 52.5 kg")), 55, "");
        AiInsight insight = new AiInsight(null, AiInsight.Type.WORKOUT_SUGGESTION, DAY, null, plan, "claude-opus-5-5", Instant.now());

        AiInsight back = converter.read(AiInsight.class, write(insight));
        assertThat(back.workout()).isEqualTo(plan);
        assertThat(back.date()).isEqualTo(DAY);
    }

    @Test
    void profileWithOverrideAndBudget() {
        Profile p = new Profile("me", "Test User", 24, 175.0, 72.5, Profile.Gender.MALE, Profile.ActivityLevel.ACTIVE,
            Profile.FitnessGoal.BULK, new Profile.TargetOverride(null, 160, null, null), new BigDecimal("3000"), Instant.now());
        Profile back = converter.read(Profile.class, write(p));
        assertThat(back.override().protein()).isEqualTo(160);
        assertThat(back.override().calories()).isNull();
        assertThat(back.monthlyBudget()).isEqualByComparingTo("3000");
    }

    @Test
    void dateQueriesCompareStrings() {
        Query q = new Query(Criteria.where("date").gte(DAY.minusDays(6)).lte(DAY));
        Document mapped = new QueryMapper(converter)
            .getMappedObject(q.getQueryObject(), context.getPersistentEntity(MealLog.class));
        Document range = (Document) mapped.get("date");
        assertThat(range.get("$gte")).isEqualTo("2026-12-09");
        assertThat(range.get("$lte")).isEqualTo("2026-12-15");
    }
}
