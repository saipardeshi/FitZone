package com.fitzone.food;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.validation.annotation.Validated;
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

import com.fitzone.common.Macros;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;

/**
 * GET    /api/foods?q=paneer&customOnly=false&limit=30   search built-in + custom foods
 * GET    /api/foods/{id}                                  one food
 * GET    /api/foods/{id}/nutrition?quantity=150           auto-fill macros for grams or pieces
 * POST   /api/foods                                       save a custom food
 * PUT    /api/foods/{id}                                  edit a custom food
 * DELETE /api/foods/{id}                                  delete a custom food
 */
@RestController
@RequestMapping("/api/foods")
@Validated
public class FoodController {

    private final FoodService service;

    public FoodController(FoodService service) {
        this.service = service;
    }

    @GetMapping
    public List<FoodItem> search(@RequestParam(required = false) String q,
                                 @RequestParam(defaultValue = "false") boolean customOnly,
                                 @RequestParam(defaultValue = "30") @Min(1) @Max(500) int limit) {
        return service.search(q, customOnly, limit);
    }

    @GetMapping("/{id}")
    public FoodItem get(@PathVariable String id) {
        return service.get(id);
    }

    @GetMapping("/{id}/nutrition")
    public Macros nutrition(@PathVariable String id,
                            @RequestParam @Positive @DecimalMax("5000") double quantity) {
        return service.get(id).macrosFor(quantity);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public FoodItem create(@Valid @RequestBody FoodItem food) {
        return service.createCustom(food);
    }

    @PutMapping("/{id}")
    public FoodItem update(@PathVariable String id, @Valid @RequestBody FoodItem food) {
        return service.updateCustom(id, food);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String id) {
        service.deleteCustom(id);
    }
}
