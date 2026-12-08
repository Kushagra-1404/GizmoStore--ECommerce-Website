package com.gizmostore.product;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * A picture stored on Cloudinary. @Embeddable = it has no table or id of its own;
 * it lives in the "product_images" table owned by Product (see Product.images).
 */
@Embeddable
@Getter
@NoArgsConstructor
@AllArgsConstructor
public class ProductImage {

    @Column(nullable = false, length = 500)
    private String url;

    /** Cloudinary's id for the file, needed to delete it later. */
    @Column(nullable = false)
    private String publicId;
}
