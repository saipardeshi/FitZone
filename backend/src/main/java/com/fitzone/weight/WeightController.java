package com.fitzone.weight;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.fitzone.common.ApiException;
import com.fitzone.common.DateRange;
import com.fitzone.profile.ProfileService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

/**
 * GET    /api/weights?from=...&to=...       weigh-ins in a range (default: last 90 days)
 * PUT    /api/weights/{date}  {"weightKg": 72.4}   add or replace that day's weigh-in
 * DELETE /api/weights/{date}
 */
@RestController
@RequestMapping("/api/weights")
public class WeightController {

    /** Same range as the profile's weight, because the newest weigh-in is copied into the profile. */
    public record WeightRequest(@NotNull @DecimalMin("30") @DecimalMax("250") Double weightKg) {}

    private final WeightLogRepository repo;
    private final ProfileService profiles;
    private final Clock clock;

    public WeightController(WeightLogRepository repo, ProfileService profiles, Clock clock) {
        this.repo = repo;
        this.profiles = profiles;
        this.clock = clock;
    }

    @GetMapping
    public List<WeightLog> list(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        LocalDate end = to != null ? to : LocalDate.now(clock);
        LocalDate start = from != null ? from : end.minusDays(89);
        DateRange range = new DateRange(start, end);
        return repo.findInRange(range.from(), range.to());
    }

    @PutMapping("/{date}")
    public WeightLog upsert(@PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                            @Valid @RequestBody WeightRequest req) {
        String id = repo.findByDate(date).map(WeightLog::id).orElse(null);
        WeightLog saved = repo.save(new WeightLog(id, date, req.weightKg(), clock.instant()));
        // Newest weigh-in drives the profile weight (and therefore the calorie/protein targets).
        repo.findFirstByOrderByDateDesc()
            .filter(latest -> latest.date().equals(date))
            .ifPresent(latest -> profiles.updateWeight(latest.weightKg()));
        return saved;
    }

    @DeleteMapping("/{date}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        if (repo.findByDate(date).isEmpty()) {
            throw ApiException.notFound("Weigh-in");
        }
        repo.deleteByDate(date);
        // If that was the newest weigh-in, the profile goes back to the latest one that is left.
        repo.findFirstByOrderByDateDesc().ifPresent(latest -> profiles.updateWeight(latest.weightKg()));
    }
}
