package com.fitzone.profile;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

/**
 * GET  /api/profile            profile + BMR/TDEE + targets ("complete": false until saved once)
 * PUT  /api/profile            create or update the profile (manual overrides included)
 * POST /api/profile/calculate  preview targets for unsaved values
 */
@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final ProfileService service;

    public ProfileController(ProfileService service) {
        this.service = service;
    }

    @GetMapping
    public ProfileService.ProfileView get() {
        return service.view();
    }

    @PutMapping
    public ProfileService.ProfileView save(@Valid @RequestBody Profile profile) {
        return service.save(profile);
    }

    @PostMapping("/calculate")
    public GoalCalculator.Plan calculate(@Valid @RequestBody Profile profile) {
        return service.preview(profile);
    }
}
