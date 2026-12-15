package com.fitzone.profile;

import java.time.Clock;
import java.util.Optional;

import org.springframework.stereotype.Service;

import com.fitzone.common.Macros;

/**
 * Reads and saves the single profile, and works out daily targets.
 */
@Service
public class ProfileService {

    /** Targets used before the user fills in a profile, so the dashboard still has goals to show. */
    public static final Macros DEFAULT_TARGETS = new Macros(2200, 120, 260, 70);

    /** Profile plus calculated numbers, as returned by the API. */
    public record ProfileView(Profile profile, GoalCalculator.Plan plan, boolean complete) {}

    private final ProfileRepository repo;
    private final Clock clock;

    public ProfileService(ProfileRepository repo, Clock clock) {
        this.repo = repo;
        this.clock = clock;
    }

    public Optional<Profile> find() {
        return repo.findById(Profile.SINGLETON_ID);
    }

    public ProfileView view() {
        return find()
            .map(p -> new ProfileView(p, GoalCalculator.plan(p), true))
            .orElse(new ProfileView(null, null, false));
    }

    public ProfileView save(Profile incoming) {
        Profile saved = repo.save(incoming.asSingleton(clock.instant()));
        return new ProfileView(saved, GoalCalculator.plan(saved), true);
    }

    /** Calculates targets for the given stats without saving (live preview in the calculator UI). */
    public GoalCalculator.Plan preview(Profile p) {
        return GoalCalculator.plan(p);
    }

    /** The targets every screen compares against. */
    public Macros targets() {
        return find().map(p -> GoalCalculator.plan(p).targets()).orElse(DEFAULT_TARGETS);
    }

    /** Keeps the profile's weight in sync with the newest weigh-in. */
    public void updateWeight(double weightKg) {
        find().ifPresent(p -> repo.save(p.withWeight(weightKg, clock.instant())));
    }
}
