package com.gizmostore.product;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.endsWith;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Sends real HTTP-style requests through the whole app (controller -> service ->
 * repository -> H2) without starting a server. MockMvc lets us check status codes
 * and JSON exactly as the React app will see them.
 */
@SpringBootTest
@AutoConfigureMockMvc
class ProductControllerTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    ProductRepository productRepository;

    @BeforeEach
    void cleanDatabase() {
        productRepository.deleteAll();
    }

    private static final String VALID_BODY = """
            {
              "name": "Pixel 9",
              "description": "Google phone",
              "price": "699.99",
              "category": " Phones ",
              "pictures": [ { "url": "https://img/p9.png", "publicId": "p9" } ]
            }
            """;

    @Test
    void createReturns201WithLocationAndNormalizedCategory() throws Exception {
        // price is sent as a string here, like the React form does: Jackson converts it
        mvc.perform(post("/api/products").contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", containsString("/api/products/")))
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.name").value("Pixel 9"))
                .andExpect(jsonPath("$.price").value(699.99))
                .andExpect(jsonPath("$.category").value("phones"))
                .andExpect(jsonPath("$.pictures[0].publicId").value("p9"));
    }

    @Test
    void createWithInvalidBodyReturns400ListingEachField() throws Exception {
        String body = """
                { "name": "", "description": "x", "price": -5, "category": "phones", "pictures": [] }
                """;
        mvc.perform(post("/api/products").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.errors.name").exists())
                .andExpect(jsonPath("$.errors.price").exists())
                .andExpect(jsonPath("$.errors.pictures").value("add at least one picture"))
                .andExpect(jsonPath("$.detail", containsString("pictures: add at least one picture")));
    }

    @Test
    void malformedJsonReturns400() throws Exception {
        mvc.perform(post("/api/products").contentType(MediaType.APPLICATION_JSON).content("{ not json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void unknownIdReturns404ProblemDetail() throws Exception {
        mvc.perform(get("/api/products/999999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Product with id 999999 not found"))
                .andExpect(jsonPath("$.instance").value("/api/products/999999"));
    }

    @Test
    void nonNumericIdReturns400() throws Exception {
        mvc.perform(get("/api/products/abc"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void listFiltersByCategoryNewestFirst() throws Exception {
        save("Old phone", "phones");
        save("Laptop", "laptops");
        save("New phone", "phones");

        mvc.perform(get("/api/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)));

        mvc.perform(get("/api/products").param("category", "phones"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].name").value("New phone"))
                .andExpect(jsonPath("$[1].name").value("Old phone"));
    }

    @Test
    void similarReturnsSameCategoryWithoutTheProductItself() throws Exception {
        Product target = save("Phone A", "phones");
        save("Phone B", "phones");
        save("Laptop", "laptops");

        mvc.perform(get("/api/products/{id}/similar", target.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].name").value("Phone B"));
    }

    @Test
    void updateReplacesFieldsAndPictures() throws Exception {
        Product existing = save("Old name", "phones");
        String body = """
                {
                  "name": "New name", "description": "Updated", "price": 10.50, "category": "tablets",
                  "pictures": [ { "url": "https://img/a.png", "publicId": "a" },
                                { "url": "https://img/b.png", "publicId": "b" } ]
                }
                """;

        mvc.perform(put("/api/products/{id}", existing.getId()).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("New name"))
                .andExpect(jsonPath("$.category").value("tablets"))
                .andExpect(jsonPath("$.pictures", hasSize(2)))
                .andExpect(jsonPath("$.pictures[1].publicId").value("b"));

        // the change really reached the database
        mvc.perform(get("/api/products/{id}", existing.getId()))
                .andExpect(jsonPath("$.price").value(10.5))
                .andExpect(jsonPath("$.pictures[0].url", endsWith("a.png")));
    }

    @Test
    void deleteReturns204ThenProductIsGone() throws Exception {
        Product existing = save("To delete", "phones");

        mvc.perform(delete("/api/products/{id}", existing.getId()))
                .andExpect(status().isNoContent());

        mvc.perform(get("/api/products/{id}", existing.getId()))
                .andExpect(status().isNotFound());

        mvc.perform(delete("/api/products/{id}", existing.getId()))
                .andExpect(status().isNotFound());
    }

    private Product save(String name, String category) {
        Product p = new Product();
        p.setName(name);
        p.setDescription("Test product");
        p.setPrice(new BigDecimal("100.00"));
        p.setCategory(category);
        p.getImages().add(new ProductImage("https://img/" + name + ".png", "id-" + name));
        return productRepository.save(p);
    }
}
