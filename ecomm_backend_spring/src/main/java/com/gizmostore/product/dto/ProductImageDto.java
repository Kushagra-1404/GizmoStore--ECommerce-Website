package com.gizmostore.product.dto;

import com.gizmostore.product.ProductImage;
import jakarta.validation.constraints.NotBlank;

/** Used in both requests and responses: { "url": "...", "publicId": "..." } */
public record ProductImageDto(
        @NotBlank String url,
        @NotBlank String publicId
) {
    public static ProductImageDto from(ProductImage image) {
        return new ProductImageDto(image.getUrl(), image.getPublicId());
    }

    public ProductImage toEntity() {
        return new ProductImage(url, publicId);
    }
}
