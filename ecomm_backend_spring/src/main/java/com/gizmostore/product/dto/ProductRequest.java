package com.gizmostore.product.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

/**
 * Body of POST /api/products and PUT /api/products/{id}.
 * The annotations are checked when the controller parameter has @Valid;
 * failures become a 400 with a list of errors (see GlobalExceptionHandler).
 */
public record ProductRequest(
        @NotBlank @Size(max = 255)
        String name,

        @NotBlank @Size(max = 5000)
        String description,

        @NotNull @DecimalMin(value = "0.01", message = "must be at least 0.01")
        @Digits(integer = 8, fraction = 2, message = "must have at most 2 decimal places")
        BigDecimal price,

        @NotBlank @Size(max = 50)
        String category,

        @NotEmpty(message = "add at least one picture")
        List<@Valid ProductImageDto> pictures
) {
}
