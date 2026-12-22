package com.fitzone.food;

import java.time.Clock;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import com.fitzone.common.ApiException;

/**
 * Food database: search, custom foods, and name lookup for the AI meal parser.
 */
@Service
public class FoodService {

    private final FoodItemRepository repo;
    private final Clock clock;

    public FoodService(FoodItemRepository repo, Clock clock) {
        this.repo = repo;
        this.clock = clock;
    }

    /**
     * Search by name or alias. Results that start with the query come first.
     * The food list is small (well under a thousand items), so filtering in memory is fine.
     */
    public List<FoodItem> search(String query, boolean customOnly, int limit) {
        List<FoodItem> all = customOnly ? repo.findByCustomTrueOrderByNameAsc() : repo.findAllByOrderByNameAsc();
        if (query == null || query.isBlank()) {
            return all.stream().limit(limit).toList();
        }
        String q = normalize(query);
        return all.stream()
            .filter(f -> matchScore(f, q) > 0)
            .sorted(Comparator.comparingInt((FoodItem f) -> -matchScore(f, q)).thenComparing(FoodItem::name))
            .limit(limit)
            .toList();
    }

    public FoodItem get(String id) {
        return repo.findById(id).orElseThrow(() -> ApiException.notFound("Food"));
    }

    public Optional<FoodItem> find(String id) {
        return id == null ? Optional.empty() : repo.findById(id);
    }

    public FoodItem createCustom(FoodItem food) {
        return repo.save(food.asCustom(null, clock.instant()));
    }

    public FoodItem updateCustom(String id, FoodItem food) {
        FoodItem existing = get(id);
        requireCustom(existing);
        return repo.save(food.asCustom(id, existing.createdAt()));
    }

    public void deleteCustom(String id) {
        requireCustom(get(id));
        repo.deleteById(id);
    }

    /** Lower-cased name and alias -> food, for matching names the AI returns. */
    public Map<String, FoodItem> nameIndex() {
        Map<String, FoodItem> index = new HashMap<>();
        for (FoodItem f : repo.findAllByOrderByNameAsc()) {
            String nameKey = normalize(f.name());
            if (!nameKey.isEmpty()) {
                index.putIfAbsent(nameKey, f);
            }
            if (f.aliases() != null) {
                f.aliases().forEach(a -> {
                    String aliasKey = normalize(a);
                    if (!aliasKey.isEmpty()) {
                        index.putIfAbsent(aliasKey, f);
                    }
                });
            }
        }
        return index;
    }

    public List<FoodItem> all() {
        return repo.findAllByOrderByNameAsc();
    }

    public static String normalize(String s) {
        return s == null ? "" : s.trim().toLowerCase(Locale.ROOT).replaceAll("\\s+", " ");
    }

    /** 3 = name starts with query, 2 = alias starts with it, 1 = contained somewhere, 0 = no match. */
    private static int matchScore(FoodItem f, String q) {
        String name = normalize(f.name());
        if (name.startsWith(q)) return 3;
        List<String> aliases = f.aliases() == null ? List.of() : f.aliases().stream().map(FoodService::normalize).toList();
        if (aliases.stream().anyMatch(a -> a.startsWith(q))) return 2;
        if (name.contains(q) || aliases.stream().anyMatch(a -> a.contains(q))) return 1;
        return 0;
    }

    private static void requireCustom(FoodItem f) {
        if (!f.userCreated()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Built-in foods cannot be changed. Save a custom food instead.");
        }
    }
}
