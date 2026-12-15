package com.fitzone.meal;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.fitzone.common.DateRange;

import jakarta.validation.Valid;

/**
 * GET    /api/meals?date=2026-12-15            meals for one day (default today)
 * GET    /api/meals?from=...&to=...            meals in a range
 * GET    /api/meals/{id}
 * POST   /api/meals                            log a meal
 * PUT    /api/meals/{id}                       edit a meal
 * DELETE /api/meals/{id}
 */
@RestController
@RequestMapping("/api/meals")
public class MealController {

    private final MealService service;
    private final Clock clock;

    public MealController(MealService service, Clock clock) {
        this.service = service;
        this.clock = clock;
    }

    @GetMapping
    public List<MealLog> list(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                              @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                              @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return service.list(DateRange.resolve(date, from, to, LocalDate.now(clock)));
    }

    @GetMapping("/{id}")
    public MealLog get(@PathVariable String id) {
        return service.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MealLog create(@Valid @RequestBody MealLog meal) {
        return service.create(meal);
    }

    @PutMapping("/{id}")
    public MealLog update(@PathVariable String id, @Valid @RequestBody MealLog meal) {
        return service.update(id, meal);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String id) {
        service.delete(id);
    }
}
