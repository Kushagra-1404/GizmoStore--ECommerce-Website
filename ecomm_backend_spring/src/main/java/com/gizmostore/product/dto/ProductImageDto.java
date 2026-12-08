package com.gizmostore.product.dto;

import com.gizmostore.product.ProductImage;

public record ProductImageDto(String url, String publicId) {

    public static ProductImageDto from(ProductImage image) {
        return new ProductImageDto(image.getUrl(), image.getPublicId());
    }
}
