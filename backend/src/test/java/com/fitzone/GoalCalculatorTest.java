package com.fitzone;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;

import org.junit.jupiter.api.Test;

import com.fitzone.profile.GoalCalculator;
import com.fitzone.profile.Profile;
import com.fitzone.profile.Profile.ActivityLevel;
import com.fitzone.profile.Profile.FitnessGoal;
import com.fitzone.profile.Profile.Gender;

class GoalCalculatorTest {

    private static Profile profile(FitnessGoal goal, Profile.TargetOverride override) {
        return new Profile("me", "Test", 25, 175.0, 70.0, Gender.MALE, ActivityLevel.MODERATE, goal, override,
            BigDecimal.ZERO, null);
    }

    @Test
    void mifflinStJeorForMaleModerate() {
        GoalCalculator.Plan plan = GoalCalculator.plan(profile(FitnessGoal.MAINTAIN, null));
        // 10*70 + 6.25*175 - 5*25 + 5 = 1673.75 -> 1674; x1.55 = 2594
        assertThat(plan.bmr()).isEqualTo(1674);
        assertThat(plan.tdee()).isEqualTo(2594);
        assertThat(plan.suggested().calories()).isEqualTo(2590);
        assertThat(plan.suggested().protein()).isEqualTo(126); // 1.8 g/kg
    }

    @Test
    void cutAndBulkAdjustCaloriesAndMacrosAddUp() {
        GoalCalculator.Plan cut = GoalCalculator.plan(profile(FitnessGoal.CUT, null));
        GoalCalculator.Plan bulk = GoalCalculator.plan(profile(FitnessGoal.BULK, null));
        assertThat(cut.suggested().calories()).isEqualTo(2080);
        assertThat(bulk.suggested().calories()).isEqualTo(2850);
        assertThat(cut.suggested().protein()).isEqualTo(154); // 2.2 g/kg

        // protein*4 + carbs*4 + fats*9 should land within a few kcal of the calorie target
        double implied = cut.suggested().caloriesFromMacros();
        assertThat(implied).isCloseTo(cut.suggested().calories(), org.assertj.core.data.Offset.offset(15.0));
    }

    @Test
    void manualOverrideKeepsGivenFieldsAndRebalancesTheRest() {
        GoalCalculator.Plan plan = GoalCalculator.plan(
            profile(FitnessGoal.MAINTAIN, new Profile.TargetOverride(2400, 160, null, null)));
        assertThat(plan.targets().calories()).isEqualTo(2400);
        assertThat(plan.targets().protein()).isEqualTo(160);
        assertThat(plan.targets().fats()).isEqualTo(67);   // 25% of 2400 kcal / 9
        assertThat(plan.targets().carbs()).isEqualTo(289); // (2400 - 160*4 - 67*9) / 4
        assertThat(plan.targets().caloriesFromMacros())
            .isCloseTo(2400, org.assertj.core.data.Offset.offset(15.0));
    }

    @Test
    void fullyManualTargetsAreKeptAsTyped() {
        GoalCalculator.Plan plan = GoalCalculator.plan(
            profile(FitnessGoal.MAINTAIN, new Profile.TargetOverride(3000, 150, 300, 90)));
        assertThat(plan.targets().carbs()).isEqualTo(300);
        assertThat(plan.targets().fats()).isEqualTo(90);
    }
}
