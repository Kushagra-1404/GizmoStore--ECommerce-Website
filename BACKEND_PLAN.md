# GizmoStore: Spring Boot backend plan (2 weeks)

Goal: replace the Node/Express + MongoDB backend (`ecomm_backend/`) with a **monolithic**
Spring Boot backend (`ecomm_backend_spring/`) using Spring Security, JWT, OAuth2,
JPA/Hibernate and PostgreSQL. Keep the React frontend (`ecomm_frontend/`) and fix it
where it doesn't follow standard practice.

Microservices, Docker, Kafka and AWS come later. This design is built so that step is easy.

---

## 0. Decisions and why

| Decision | Why |
|---|---|
| **Monolith** (one app, one deployment, one database) | It's the right first step. Learn the layers, transactions and security in one place before distributing them. |
| **Package by feature** (`product/`, `cart/`, `order/`...), each with controller → service → repository inside | This is still a monolith, a *modular monolith*. Each feature folder becomes a microservice candidate later. Layer-first (`controller/`, `service/`...) also works; it just spreads one feature over five folders. |
| **Rule: features talk through services only** | `OrderService` may call `CartService`, but never `CartItemRepository`. That's the same boundary microservices have. |
| **`application.properties`** | Same thing as `application.yml`; use whichever you like, but only one of them. |
| **Secrets only through environment variables** (`${DB_PASSWORD:default}`) | Never commit secrets. This is also how Docker and AWS will supply them later. |
| **DTOs, never entities, in responses** | You control the JSON, the password never leaks, and you avoid lazy-loading and recursion errors. |
| **`id` instead of `_id`; camelCase JSON** | `_id` is a MongoDB leftover. ✅ Frontend renamed on Day 2. |
| **The server computes all prices and totals; the user comes from the JWT** | The current app trusts prices, carts and user ids sent by the browser. That's a security hole. |
| **STOMP over WebSocket** instead of socket.io | Spring supports it natively. socket.io would need a third-party server. |
| **Spring Boot 4.2 / Java 21** | The current release. Most tutorials are still on Boot 3; see section 8 for the differences. |

---

## 1. Problems in the current frontend and backend

### Must fix (security or correctness)

| Problem (where) | Why it's a problem | Fix |
|---|---|---|
| The client sends **prices and the cart** (`{userId, productId, price}`, `createOrder({cart: user.cart})`) | Anyone can use the browser devtools to buy a $999 phone for $1. | The server looks up prices. The client sends only `productId` and `quantity`. |
| The client sends **`userId`** in bodies and URLs; `DELETE /products` checks admin rights from the body | Anyone can act as any user, or as an admin. | Use a JWT. The server takes the user from the token. |
| **The order is created by the browser, after payment** (`CheckoutForm.js`) | If the tab closes after paying, the customer has paid but has no order. A user could also create orders without paying. | The server creates a PENDING order and the PaymentIntent, then verifies the payment with Stripe and marks the order PAID. |
| **Stripe amount unit** (`amount: user.cart.total`) | Stripe uses cents, so a $999 cart is charged $9.99 (unless prices were entered in cents). | The server computes `total × 100`. |
| **Socket effect has a stale `user`** (`App.js`, `useEffect(..., [])`) | It crashes on `user._id` after a later login, or misses notifications. | Rewrite it with STOMP, depending on `[user?.token]`. |
| **Admin endpoints are open** (`GET /orders`, `GET /users`, mark-shipped, product writes, image delete) | Hiding pages in React protects nothing; anyone can call these with Postman. | Add Spring Security role rules. |

### Should fix (cheap, standard)

| Problem | Fix |
|---|---|
| Hard-coded API URL in 3 files | ✅ **Done on Day 1**: `REACT_APP_API_URL` in `ecomm_frontend/.env` |
| `ws://localhost:8080` hard-coded in `App.js` | Day 11: build it from `REACT_APP_API_URL` |
| Non-RESTful URLs (`/products/add-to-cart`, `/users/:id/updateNotifications`, `/create-payment`) | Use the new API (section 2) |
| Product create/update/delete return the **whole list** | ✅ **Day 2**: single product (201/200) or 204; `productSlice` updates one item |
| Cart page and admin order modal **rebuild items by filtering all products in Redux** | The cart and order APIs return items with name, price and image |
| Errors are plain strings (`error.data`) | Return `ProblemDetail` JSON; the frontend shows `error.data.detail` (✅ product forms on Day 2; Login/Signup on Day 3) |
| Stripe publishable key and Cloudinary name are hard-coded | Move them to `.env` (they're public, but they're config) |
| `public/index.html` hard-coded an old build's `main.*.js`/`main.*.css` | ✅ **Fixed on Day 2** (CRA injects the right files on every build) |

### Later

- Signed Cloudinary uploads (the unsigned preset lets anyone upload)
- JWT in httpOnly cookies + refresh tokens instead of `localStorage`
- Product pagination and search
- Moving the remaining `axios` calls into RTK Query

---

## 2. API design (everything under `/api`)

**Auth and users**

| Method | Endpoint | Who | Returns |
|---|---|---|---|
| POST | `/api/auth/signup` `{name, email, password}` | public | `201 {token, user}` |
| POST | `/api/auth/login` `{email, password}` | public | `{token, user}` |
| GET | `/oauth2/authorization/google` | public | (Spring) redirects to Google |
| GET | `/api/users/me` | user | the user, with `cart` and `notifications` |
| PATCH | `/api/users/me/notifications/read` | user | 204 |
| PATCH | `/api/users/me/password` `{currentPassword, newPassword}` | user | 204 *(optional)* |
| POST | `/api/auth/forgot-password` `{email}` | public | always 200 *(optional)* |
| POST | `/api/auth/reset-password` `{token, newPassword}` | public | 204 *(optional)* |
| GET | `/api/users` | admin | users with their order counts |

**Products and images**

| Method | Endpoint | Who | Returns |
|---|---|---|---|
| GET | `/api/products?category=phones` | public | list, newest first (no param means all) ✅ |
| GET | `/api/products/{id}` | public | product ✅ |
| GET | `/api/products/{id}/similar` | public | up to 5 from the same category ✅ |
| POST | `/api/products` | admin | `201` product ✅ *(admin check on Day 9)* |
| PUT | `/api/products/{id}` | admin | product ✅ *(admin check on Day 9)* |
| DELETE | `/api/products/{id}` | admin | 204 ✅ *(admin check on Day 9)* |
| DELETE | `/api/images/{publicId}` | admin | 204 (Cloudinary) |

**Cart**

| Method | Endpoint | Who | Returns |
|---|---|---|---|
| GET | `/api/cart` | user | `{items:[{productId,name,price,image,quantity,subtotal}], count, total}` |
| POST | `/api/cart/items` `{productId, quantity}` | user | cart |
| PATCH | `/api/cart/items/{productId}` `{quantity}` | user | cart (quantity 0 removes the item) |
| DELETE | `/api/cart/items/{productId}` | user | cart |

**Orders and payment**

| Method | Endpoint | Who | Returns |
|---|---|---|---|
| POST | `/api/orders` `{address, country}` | user | `201 {orderId, clientSecret}`: a PENDING order from the server cart, plus a Stripe PaymentIntent |
| POST | `/api/orders/{id}/confirm` | user | The server checks the PaymentIntent with Stripe, then marks the order PAID, clears the cart and notifies the admin |
| GET | `/api/orders/me` | user | my orders |
| GET | `/api/orders` | admin | all orders, with owner `{id,name,email}` and items |
| PATCH | `/api/orders/{id}/status` `{status:"SHIPPED"}` | admin | the order; also notifies the user |

**WebSocket (STOMP)**

| Endpoint | Purpose |
|---|---|
| `/ws` | connection endpoint; send `Authorization: Bearer ...` in the CONNECT headers |
| `/topic/admin/orders` | new paid orders, for admins |
| `/user/queue/notifications` | "your order shipped", for one user |

Cart responses go into `user.cart` in `userSlice`, so the navbar keeps reading `user.cart.count`.

---

## 3. Database

```
users          (id, name, email UNIQUE, password NULL, google_id NULL UNIQUE,
                email_verified, role, created_at, updated_at)            ✅ entity done
products       (id, name, description, price NUMERIC(10,2), category,
                created_at, updated_at)                                  ✅ entity done
product_images (product_id FK, position, url, public_id)                 ✅ entity done
cart_items     (id, user_id FK, product_id FK, quantity, UNIQUE(user_id, product_id))
orders         (id, user_id FK, status, total, address, country,
                payment_intent_id, created_at, updated_at)
order_items    (id, order_id FK, product_id FK, quantity, unit_price)
notifications  (id, user_id FK, message, read, created_at)
password_reset_tokens (id, user_id FK, token_hash, expires_at, used)     -- optional
```

- `role`: `USER` | `ADMIN`. Order `status`: `PENDING` | `PAID` | `SHIPPED` | `CANCELLED`.
- `unit_price` on `order_items` keeps the price the order was placed at.
- Cart totals are computed from the rows, never stored.
- `password` is null for Google-only users, and `google_id` is null for password-only users.

---

## 4. Login: email + password **and** Google

Both methods end the same way: the backend issues **its own JWT**. Everything after
login only sees that token.

```
Email + password ──► POST /api/auth/login ──► check BCrypt hash ─┐
                                                                  ├──► issue JWT ──► frontend
Google ──► /oauth2/authorization/google ──► Google confirms ─────┘
```

| Situation | Backend response |
|---|---|
| Signup with an email that's already registered | `409` "Email already registered" |
| Wrong email **or** wrong password | the same `401` "Invalid email or password" (never reveal which) |
| Password login on a Google-only account | `401` "This account uses Google sign-in" |
| Google login, email already exists as a password account | Link the accounts (set `google_id`), **only if** Google says `email_verified = true` |
| Google login, new email | Create the user with `password = null`, `email_verified = true` |

Rules:
- Lowercase and trim emails.
- `@Size(min = 8)` on passwords.
- Never put the password or its hash in a DTO.

Use Spring Security's own machinery for password login:

```java
// SecurityConfig: PasswordEncoder bean is already there (BCrypt)
@Bean
AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
    return config.getAuthenticationManager();
}

// UserDetailsServiceImpl: Spring calls this to load the user by email
public UserDetails loadUserByUsername(String email) {
    User u = userRepository.findByEmailIgnoreCase(email)
        .orElseThrow(() -> new UsernameNotFoundException("Invalid email or password"));
    return new AppUserPrincipal(u);   // wraps id, email, password hash, role
}

// AuthService.login
Authentication auth = authenticationManager.authenticate(
    new UsernamePasswordAuthenticationToken(email.trim().toLowerCase(), password));
AppUserPrincipal principal = (AppUserPrincipal) auth.getPrincipal();
return new AuthResponse(jwtService.generateToken(principal), UserResponse.from(principal.getUser()));
```

Map `BadCredentialsException` to 401 in `GlobalExceptionHandler`. Signup saves
`passwordEncoder.encode(password)` and returns `{token, user}` (logged in right away).

---

## 5. Two-week plan

Each day has backend work, any frontend change, and what to learn.

### Week 1: core monolith (no login protection yet)

- [x] **Day 1: Setup and first entity** *(scaffolded, see "Your Day 1 tasks" below)*
  - Spring Boot 4.2 project, Postgres config, package structure, `BaseEntity`.
  - `Product` + `ProductImage` + repository + service + `GET /api/products`, with DTOs.
  - `User` entity shaped for both login methods, `Role`, `UserRepository`.
  - Temporary `SecurityConfig` (permitAll), `CorsConfig`, BCrypt `PasswordEncoder` bean.
  - A test on in-memory H2.
  - Frontend: `REACT_APP_API_URL` in `axios.js`, `appApi.js` and `CheckoutForm.js`.
  - **Your Day 1 tasks:**
    - Install JDK 21, PostgreSQL, pgAdmin and IntelliJ.
    - Run the app (see `ecomm_backend_spring/README.md`).
    - Insert a product with SQL and call it from Postman.
    - Read every class and its comments.
    - Learn: `@Entity`, `@Id`, `JpaRepository`, dependency injection, `@Transactional`.

- [x] **Day 2: Products, done properly** *(done, see "What Day 2 added" below)*
  - `GET /{id}`, `GET /{id}/similar`, `?category=`, `POST`, `PUT /{id}`, `DELETE /{id}`.
  - Request DTO with `@Valid` (`@NotBlank`, `@DecimalMin`, `@Digits`, `@NotEmpty` pictures).
  - `GlobalExceptionHandler` (`@RestControllerAdvice`) returning `ProblemDetail`, and a `NotFoundException` → 404.
  - Frontend:
    - Rename `_id` → `id`. Search and review each hit; don't touch `user_id`/`product_id` variables blindly.
    - Use `/api/products...` paths.
    - `public_id` → `publicId` in `NewProduct.js` and `EditProductPage.js`.
    - Send `pictures` instead of `images`.
    - Make `productSlice` add, replace or remove one item.
    - `ProductPage` calls `/similar`.
  - Learn: HTTP status codes (200/201/204/400/404), why DTOs.
  - **What Day 2 added** (read these files in this order):
    1. `product/dto/ProductRequest.java`: validation annotations on the request body.
    2. `product/ProductRepository.java`: queries derived from method names.
    3. `product/ProductService.java`: `@Transactional`, dirty checking in `update` (no `save()` call), why the image list is cleared and refilled.
    4. `product/ProductController.java`: status codes, `201` + `Location` header, `204`.
    5. `common/GlobalExceptionHandler.java` + `NotFoundException.java`: every error is the same JSON shape.
    6. `application.properties`: `default_batch_fetch_size` fixes N+1 (listing products runs 2 queries, not 1 + one per product).
    7. `ProductControllerTest.java`: MockMvc tests for every endpoint and error case.
  - Frontend extras: `ProductPage` shows "Product not found" on a 404; uploads store Cloudinary's `https` URL; the stale bundle lines in `public/index.html` are gone; `.env` now points at `http://localhost:8080`.
  - Still on the old Node routes until their day: login/signup (Day 3), cart (Day 4), orders (Day 5), image delete (Day 10), notifications (Day 11). Those screens won't work against the Spring backend yet.
  - **Your Day 2 tasks:** pull the branch, run the backend and the frontend, and create a product from Postman (`POST http://localhost:8080/api/products`, body in `ProductControllerTest`). Try invalid bodies and look at the 400 errors. Read the SQL in the console when you open the home page.

- [ ] **Day 3: Users, signup and login (no JWT yet)**
  - `AuthController` + `AuthService`: signup (normalize email, 409 on duplicate, BCrypt) and login (generic 401). Both return a `UserResponse` record (no password).
  - Frontend: `Login`/`Signup` show `error.data.detail`; add "Confirm password" to `Signup`.
  - Learn: password hashing, unique constraints.

- [ ] **Day 4: Cart**
  - `CartItem` (`@ManyToOne` user and product, unique `(user, product)`), the 4 cart endpoints, `@Transactional`, server-side prices.
  - Until Day 8, read the user from a temporary `X-User-Id` header.
  - Frontend: new cart endpoints in `appApi.js`; `CartPage` renders `cart.items`.
  - Learn: relationships, `FetchType.LAZY`, transactions.

- [ ] **Day 5: Orders and notifications (no payment yet)**
  - `Order` + `OrderItem` (`@OneToMany(mappedBy, cascade = ALL, orphanRemoval = true)`).
  - `POST /api/orders` copies the cart (via `CartService`).
  - `GET /api/orders/me`, admin `GET /api/orders`, `PATCH /api/orders/{id}/status`.
  - The `Notification` entity, plus `GET /api/users` for admin.
  - Frontend: `OrdersPage`, `OrdersAdminPage` (the modal uses `order.items`), `ClientsAdminPage`.
  - Learn: the N+1 problem, `JOIN FETCH` and `@EntityGraph`.

- [ ] **Days 6–7: Buffer and review**
  - Catch up on anything unfinished.
  - `DataSeeder` (`CommandLineRunner`) creates an admin and some products.
  - Swagger UI (`springdoc-openapi`).
  - Re-check the "features talk through services only" rule.

### Week 2: security, payments, real-time, OAuth2

- [ ] **Day 8: JWT authentication**
  - `JwtService` (jjwt), `JwtAuthFilter extends OncePerRequestFilter`, `UserDetailsServiceImpl`, `AppUserPrincipal`, `AuthenticationManager` (section 4).
  - Signup and login return `{token, user}`; add `GET /api/users/me`.
  - Remove `X-User-Id`; use `@AuthenticationPrincipal`.
  - Frontend:
    - `prepareHeaders` in `appApi.js`, a request interceptor in `axios.js`, and the header in `CheckoutForm.js`.
    - Log out on 401.
    - Store `token` in `userSlice`.
  - Learn: the security filter chain, what is inside a JWT.

- [ ] **Day 9: Authorization**
  - URL rules: public `GET /api/products/**` and `/api/auth/**`; ADMIN for product writes, images, `GET /api/users`, `GET /api/orders` and order status; authenticated for everything else.
  - `@EnableMethodSecurity` / `@PreAuthorize`, and JSON 401/403 responses.
  - MockMvc tests: a user can't delete a product, a guest can't list orders.
  - Learn: authentication vs. authorization, `ROLE_` prefix.

- [ ] **Day 10: Stripe (server-driven)**
  - `POST /api/orders` creates a PENDING order and a PaymentIntent (`amount = total × 100`).
  - `POST /api/orders/{id}/confirm` retrieves the PaymentIntent; if it `succeeded`, mark the order PAID, clear the cart and notify.
  - Cloudinary delete (admin).
  - Frontend `CheckoutForm`: create order → `confirmCardPayment` → confirm → `/orders`.
  - Stretch: Stripe webhooks with the Stripe CLI.

- [ ] **Day 11: Real-time notifications (STOMP)**
  - `WebSocketConfig` (`/ws`), a `ChannelInterceptor` that checks the JWT on CONNECT.
  - `NotificationService` saves, then sends (`/topic/admin/orders`, `convertAndSendToUser(..., "/queue/notifications")`).
  - Frontend: replace socket.io with `@stomp/stompjs` in `App.js`:
    ```js
    useEffect(() => {
      if (!user?.token) return;
      const client = new Client({
        brokerURL: process.env.REACT_APP_API_URL.replace(/^http/, "ws") + "/ws",
        connectHeaders: { Authorization: `Bearer ${user.token}` },
      });
      client.onConnect = () => {
        client.subscribe("/user/queue/notifications", (m) => dispatch(addNotification(JSON.parse(m.body))));
        if (user.isAdmin) client.subscribe("/topic/admin/orders", (m) => dispatch(addNotification(JSON.parse(m.body))));
      };
      client.activate();
      return () => client.deactivate();
    }, [user?.token]);
    ```

- [ ] **Day 12: Google login (OAuth2)**
  - Google Cloud Console credentials, `spring.security.oauth2.client.registration.google.*` (from env vars), `oauth2Login()`.
  - `OAuth2SuccessHandler`: find by `google_id` → else link by verified email → else create; issue the JWT; redirect to `{frontend-url}/oauth2/redirect?token=...`.
  - Frontend: "Continue with Google" under the email form, and an `/oauth2/redirect` page that stores the token and loads `/api/users/me`.
  - Learn: the authorization-code flow; OAuth2 login vs. your own JWT.

- [ ] **Day 13: Hardening**
  - Flyway (`spring-boot-starter-flyway`): write `V1__init.sql` from the current schema, set `ddl-auto=validate`, recreate the database.
  - Tests: `@DataJpaTest` for a repository; a service test for "the order total comes from database prices".
  - Move the Stripe publishable key and Cloudinary name to the frontend `.env`.
  - Optional: forgot/reset password (`spring-boot-starter-mail`, Mailtrap; store only the token hash, 15-minute expiry).

- [ ] **Day 14: Buffer, README and demo**
  - End-to-end run: signup → cart → pay → admin ships → user notified → Google login → login with password.
  - Update the README (architecture, how to run, environment variables).
  - Archive `ecomm_backend/` (Node) once everything works.

### After the two weeks

Email verification, change password, login rate limiting, refresh tokens, pagination,
signed Cloudinary uploads. Then: Docker → deploy → split out a service → Kafka for
"order paid" events.

---

## 6. Environment variables

| Variable | Used for | From |
|---|---|---|
| `DB_URL`, `DB_USER`, `DB_PASSWORD` | PostgreSQL | Day 1 |
| `FRONTEND_URL` | CORS, OAuth2 redirect | Day 1 |
| `JWT_SECRET` (≥ 32 random bytes, Base64) | signing JWTs | Day 8 |
| `STRIPE_SECRET` | Stripe server API | Day 10 |
| `CLOUDINARY_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | image delete | Day 10 |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | OAuth2 | Day 12 |

Frontend (`ecomm_frontend/.env`, public values only): `REACT_APP_API_URL` ✅, and later
`REACT_APP_STRIPE_PUBLISHABLE_KEY` and `REACT_APP_CLOUDINARY_NAME`.

---

## 7. Common pitfalls

- **CORS:** configured once in `CorsConfig` and enabled with `http.cors(...)`. `@CrossOrigin` alone is not enough with Spring Security.
- **Lombok on entities:** use `@Getter`/`@Setter`, not `@Data`.
- **`LazyInitializationException`:** map to DTOs inside `@Transactional` service methods (`open-in-view=false` is set on purpose).
- **`StackOverflowError` in JSON:** you returned an entity. Return a DTO.
- **N+1 queries** (users → orders): `JOIN FETCH` or `@EntityGraph`.
- **Roles:** `hasRole("ADMIN")` checks the authority `ROLE_ADMIN`. The frontend reads `isAdmin`, so the `UserResponse` record should have a `boolean isAdmin` component (records serialize by component name).
- **Money:** always `BigDecimal` / `NUMERIC`, never `double`.
- **Data:** don't migrate the Mongo data. Seed fresh data.

## 8. Spring Boot 4 vs. the tutorials you'll find (mostly Boot 3)

- The web starter is `spring-boot-starter-webmvc` (the old name was `spring-boot-starter-web`).
- **Jackson 3:** `ObjectMapper` and friends moved to the `tools.jackson.*` packages. The annotations (`@JsonProperty`, `@JsonIgnore`) are still in `com.fasterxml.jackson.annotation`.
- Test slices are split into their own starters. If `@WebMvcTest`, `@AutoConfigureMockMvc` or `@DataJpaTest` won't import, add `spring-boot-starter-webmvc-test` or `spring-boot-starter-data-jpa-test` (test scope).
- Flyway needs `spring-boot-starter-flyway`, not just `flyway-core`.
- **Spring Security 7:** only the lambda DSL (`http.csrf(c -> c.disable())`). `WebSecurityConfigurerAdapter` and `.and()` from old tutorials no longer exist.
- If tutorial code doesn't compile, check the Spring Boot 4.0 migration guide before fighting it.
