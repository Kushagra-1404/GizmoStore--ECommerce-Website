package com.gizmostore.product;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/**
 * Spring Data writes the SQL for you from the method names.
 * JpaRepository already gives save, findById, findAll, existsById, deleteById, ...
 */
public interface ProductRepository extends JpaRepository<Product, Long> {

    /** Newest first. SQL: ... ORDER BY id DESC */
    List<Product> findAllByOrderByIdDesc();

    /** SQL: ... WHERE category = ? ORDER BY id DESC */
    List<Product> findByCategoryOrderByIdDesc(String category);

    /** Up to 5 other products in the same category. SQL: ... WHERE category = ? AND id <> ? ORDER BY id DESC LIMIT 5 */
    List<Product> findTop5ByCategoryAndIdNotOrderByIdDesc(String category, Long id);
}
