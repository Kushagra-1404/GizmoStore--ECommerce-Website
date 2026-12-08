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

The result is `[]` because the database is empty. Add a product by hand (Day 2 adds the
API for this, and Day 6 adds a seeder):

```sql
INSERT INTO products (name, description, price, category, created_at, updated_at)
VALUES ('iPhone 15', 'Apple smartphone, 128 GB', 799.00, 'phones', now(), now());

INSERT INTO product_images (product_id, position, url, public_id)
VALUES (currval('products_id_seq'), 0,
        'https://res.cloudinary.com/demo/image/upload/sample.jpg', 'sample');
```

Calling the endpoint again returns:

```json
[{"id":1,"name":"iPhone 15","description":"Apple smartphone, 128 GB","price":799.00,
  "category":"phones","pictures":[{"url":"https://res.cloudinary.com/demo/image/upload/sample.jpg","publicId":"sample"}]}]
```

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
├─ common/      BaseEntity (id, createdAt, updatedAt)
├─ product/     Product, ProductImage, ProductRepository, ProductService, ProductController, dto/
└─ user/        User (email/password + Google in one table), Role, UserRepository
                (still to come: auth/, security/, cart/, order/, payment/, notification/)
```

Each feature has its own controller → service → repository layers.

**Rule:** a feature may call another feature's **service**, never its repository or
entities directly. That boundary keeps the monolith modular, and lets you split a
feature into a microservice later.

## Connect the React frontend

The frontend reads its backend URL from `REACT_APP_API_URL` (see `../ecomm_frontend/.env`).
To point it at this backend, create `ecomm_frontend/.env.local` containing:

```
REACT_APP_API_URL=http://localhost:8080
```

Then restart `npm start`. The pages won't work against this backend until **Day 2**,
which moves the frontend to the new `/api/...` URLs and `id` fields.
