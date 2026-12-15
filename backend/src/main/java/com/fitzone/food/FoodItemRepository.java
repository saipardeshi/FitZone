package com.fitzone.food;

import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;

public interface FoodItemRepository extends MongoRepository<FoodItem, String> {

    List<FoodItem> findByCustomTrueOrderByNameAsc();

    List<FoodItem> findAllByOrderByNameAsc();
}
