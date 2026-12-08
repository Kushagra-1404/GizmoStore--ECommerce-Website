package com.gizmostore.product.dto;

import com.gizmostore.product.Product;

import java.math.BigDecimal;
import java.util.List;

/**
 * What the API sends to the frontend. We never return the Product entity itself:
 * the JSON shape stays under our control and lazy fields can't explode.
 *
 * "pictures" keeps the name the React components already read.
 */
public record ProductResponse(
        Long id,
        String name,
        String description,
        BigDecimal price,
        String category,
        List<ProductImageDto> pictures
) {
    public static ProductResponse from(Product product) {
        return new ProductResponse(
                product.getId(),
                product.getName(),
                product.getDescription(),
                product.getPrice(),
                product.getCategory(),
                product.getImages().stream().map(ProductImageDto::from).toList()
        );
    }
}
