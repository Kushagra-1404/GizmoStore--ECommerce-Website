package com.gizmostore.product;

import com.gizmostore.product.dto.ProductResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** Starts the whole app against in-memory H2 (see src/test/resources/application.properties). */
@SpringBootTest
class ProductServiceTest {

    @Autowired
    ProductRepository productRepository;

    @Autowired
    ProductService productService;

    @BeforeEach
    void cleanDatabase() {
        productRepository.deleteAll(); // tests share one H2 database: start each test empty
    }

    @Test
    void findAllReturnsNewestFirstWithPictures() {
        productRepository.save(product("Old phone", "phones"));
        productRepository.save(product("New laptop", "laptops"));

        List<ProductResponse> products = productService.findAll(null);

        assertThat(products).extracting(ProductResponse::name)
                .containsExactly("New laptop", "Old phone");
        assertThat(products.getFirst().pictures())
                .singleElement()
                .satisfies(p -> assertThat(p.publicId()).isEqualTo("img-New laptop"));
    }

    private static Product product(String name, String category) {
        Product p = new Product();
        p.setName(name);
        p.setDescription("A test product");
        p.setPrice(new BigDecimal("499.99"));
        p.setCategory(category);
        p.getImages().add(new ProductImage("https://example.com/" + name + ".png", "img-" + name));
        return p;
    }
}
