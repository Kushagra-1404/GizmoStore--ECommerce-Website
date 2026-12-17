package com.gizmostore.product;

import com.gizmostore.common.NotFoundException;
import com.gizmostore.product.dto.ProductImageDto;
import com.gizmostore.product.dto.ProductRequest;
import com.gizmostore.product.dto.ProductResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

/**
 * Business logic lives here, not in the controller.
 * Other features (cart, order) will call THIS class, never ProductRepository directly.
 *
 * Every public method maps entities to DTOs inside its transaction, so lazy
 * collections (images) can still be loaded (open-in-view is off).
 */
@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepository;

    /** All products, or only one category when {@code category} is given. Newest first. */
    @Transactional(readOnly = true)
    public List<ProductResponse> findAll(String category) {
        List<Product> products = (category == null || category.isBlank())
                ? productRepository.findAllByOrderByIdDesc()
                : productRepository.findByCategoryOrderByIdDesc(normalizeCategory(category));
        return toResponses(products);
    }

    @Transactional(readOnly = true)
    public ProductResponse findById(Long id) {
        return ProductResponse.from(getProduct(id));
    }

    /** Up to 5 other products from the same category (the product itself is excluded). */
    @Transactional(readOnly = true)
    public List<ProductResponse> findSimilar(Long id) {
        Product product = getProduct(id);
        return toResponses(productRepository.findTop5ByCategoryAndIdNotOrderByIdDesc(product.getCategory(), id));
    }

    @Transactional
    public ProductResponse create(ProductRequest request) {
        Product product = new Product();
        copyFields(request, product);
        return ProductResponse.from(productRepository.save(product));
    }

    /**
     * No save() call needed: the product was loaded inside this transaction, so
     * Hibernate tracks it ("managed entity") and writes the changes on commit.
     * This is called dirty checking.
     */
    @Transactional
    public ProductResponse update(Long id, ProductRequest request) {
        Product product = getProduct(id);
        copyFields(request, product);
        return ProductResponse.from(product);
    }

    /**
     * Deletes the product row and its product_images rows.
     * Day 10: also delete the pictures from Cloudinary.
     * Day 4/5: decide what happens to carts and orders that reference the product
     * (order_items keep the row via a foreign key, so you'll likely switch to a
     * soft delete: an "active" flag instead of a real DELETE).
     */
    @Transactional
    public void delete(Long id) {
        Product product = getProduct(id);
        productRepository.delete(product);
    }

    // ---------- helpers ----------

    private Product getProduct(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> NotFoundException.of("Product", id));
    }

    private void copyFields(ProductRequest request, Product product) {
        product.setName(request.name().trim());
        product.setDescription(request.description().trim());
        product.setPrice(request.price());
        product.setCategory(normalizeCategory(request.category()));
        // Replace the whole list: clear() + addAll() lets Hibernate update the
        // existing collection instead of losing track of it.
        product.getImages().clear();
        product.getImages().addAll(request.pictures().stream().map(ProductImageDto::toEntity).toList());
    }

    /** "Phones " and "phones" are the same category. */
    private static String normalizeCategory(String category) {
        return category.trim().toLowerCase(Locale.ROOT);
    }

    private static List<ProductResponse> toResponses(List<Product> products) {
        return products.stream().map(ProductResponse::from).toList();
    }
}
