package com.gizmostore.product;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/**
 * Spring Data writes the SQL for you from the method names.
 * JpaRepository already gives save, findById, findAll, deleteById, ...
 */
public interface ProductRepository extends JpaRepository<Product, Long> {

    /** Newest first (the Node version sorted by _id descending). */
    List<Product> findAllByOrderByIdDesc();

    // Day 2: List<Product> findByCategoryOrderByIdDesc(String category);
}
