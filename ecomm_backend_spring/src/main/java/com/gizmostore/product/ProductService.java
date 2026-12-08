package com.gizmostore.product;

import com.gizmostore.product.dto.ProductResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Business logic lives here, not in the controller.
 * Other features (cart, order) will call THIS class, never ProductRepository directly.
 */
@Service
@RequiredArgsConstructor // Lombok: constructor for final fields = constructor injection
public class ProductService {

    private final ProductRepository productRepository;

    /**
     * readOnly transaction: the DB session stays open while we map to DTOs,
     * so the lazy "images" collection can be loaded.
     */
    @Transactional(readOnly = true)
    public List<ProductResponse> findAll() {
        return productRepository.findAllByOrderByIdDesc()
                .stream()
                .map(ProductResponse::from)
                .toList();
    }

    // Day 2: findById, findByCategory, findSimilar, create, update, delete
}
