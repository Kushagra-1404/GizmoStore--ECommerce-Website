# GizmoStore backend (Spring Boot)

Monolithic REST API for the GizmoStore React frontend, replacing the Node/Express
backend in `../ecomm_backend`. The day-by-day plan is in [`../BACKEND_PLAN.md`](../BACKEND_PLAN.md).

**Stack:** Java 21 · Spring Boot 4.2 · Spring Web MVC · Spring Data JPA (Hibernate 7) ·
PostgreSQL · Spring Security (JWT + OAuth2 coming on Days 8–12) · Lombok · Maven

## Run it locally

### 1. Install the tools

- **JDK 21** (for example Eclipse Temurin 21). Check with `java -version`.
- **PostgreSQL 16+** and pgAdmin, from postgresql.org. A free hosted database
  (Neon, Supabase, Render) also works.
- **IntelliJ IDEA Community** (recommended). Install the Lombok plugin, and turn on
  *Settings → Build → Compiler → Annotation Processors → Enable annotation processing*.

You don't need to install Maven. The project includes the Maven Wrapper
(`./mvnw`, or `mvnw.cmd` on Windows), which downloads the right Maven version on first use.

### 2. Create the database

In pgAdmin or `psql`:

```sql
CREATE DATABASE gizmostore;
```

### 3. Configure the connection

`src/main/resources/application.properties` defaults to
`jdbc:postgresql://localhost:5432/gizmostore` with user `postgres` and password `postgres`.
If yours are different, don't edit the file. Set environment variables instead (in IntelliJ:
*Run → Edit Configurations → Environment variables*):

| Variable | Example |
|---|---|
| `DB_URL` | `jdbc:postgresql://localhost:5432/gizmostore` |
| `DB_USER` | `postgres` |
| `DB_PASSWORD` | your password |
| `FRONTEND_URL` | `http://localhost:3001` (allowed by CORS) |

### 4. Start the app

```bash
./mvnw spring-boot:run
```

Or run `GizmostoreApplication` from IntelliJ. On startup Hibernate creates the tables
(`ddl-auto=update`), and the SQL appears in the console.

### 5. Try it

```bash
curl http://localhost:8080/api/products
```

The result is `[]` because the database is empty. Create a product (in Postman, or with curl):

```bash
curl -X POST http://localhost:8080/api/products \
  -H "Content-Type: application/json" \
  -d '{"name":"iPhone 15","description":"Apple smartphone, 128 GB","price":799,
       "category":"phones",
       "pictures":[{"url":"https://res.cloudinary.com/demo/image/upload/sample.jpg","publicId":"sample"}]}'
```

The response is `201 Created` with the new product:

```json
{"id":1,"name":"iPhone 15","description":"Apple smartphone, 128 GB","price":799,
 "category":"phones","pictures":[{"url":"https://res.cloudinary.com/demo/image/upload/sample.jpg","publicId":"sample"}]}
```

### Product endpoints

| Method | URL | Result |
|---|---|---|
| GET | `/api/products` | all products, newest first |
| GET | `/api/products?category=phones` | one category |
| GET | `/api/products/{id}` | one product, or `404` |
| GET | `/api/products/{id}/similar` | up to 5 others from the same category |
| POST | `/api/products` | `201` + `Location` header, or `400` with field errors |
| PUT | `/api/products/{id}` | replaces all fields and pictures |
| DELETE | `/api/products/{id}` | `204`, or `404` |

Errors always have the same JSON shape (`ProblemDetail`):

```json
{"title":"Bad Request","status":400,
 "detail":"price: must be at least 0.01","errors":{"price":"must be at least 0.01"}}
```

All endpoints are open until Day 8–9, when login and admin-only rules arrive.

### 6. Run the tests

```bash
./mvnw test
```

The tests use an in-memory H2 database (`src/test/resources/application.properties`),
so they don't need Postgres.

## Project layout (package by feature)

```
src/main/java/com/gizmostore
├─ GizmostoreApplication.java   entry point
├─ config/      SecurityConfig (permitAll until Day 8), CorsConfig
├─ common/      BaseEntity, GlobalExceptionHandler (JSON errors), NotFoundException
├─ product/     Product, ProductImage, ProductRepository, ProductService, ProductController, dto/
└─ user/        User (email/password + Google in one table), Role, UserRepository
                (still to come: auth/, security/, cart/, order/, payment/, notification/)
```

Each feature has its own controller → service → repository layers.

**Rule:** a feature may call another feature's **service**, never its repository or
entities directly. That boundary keeps the monolith modular, and lets you split a
feature into a microservice later.

## Connect the React frontend

The frontend reads its backend URL from `REACT_APP_API_URL` in `../ecomm_frontend/.env`,
which points at `http://localhost:8080` (this backend). Run both:

In `ecomm_backend_spring/`:

```bash
./mvnw spring-boot:run
```

In `ecomm_frontend/` (opens `localhost:3001`):

```bash
npm install && npm start
```

The frontend is finished and already calls every endpoint of the plan. Product pages and
the admin product screens work now; the other screens start working as you build their
endpoints. [`../FRONTEND_CHANGES.md`](../FRONTEND_CHANGES.md) lists which screen needs which
endpoint, and the exact JSON each one must return.
