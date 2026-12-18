# Frontend changes and the API contract

All frontend work for the new Spring Boot backend is **done**. You only build the backend,
following [`BACKEND_PLAN.md`](BACKEND_PLAN.md).

The frontend now calls the new API (`/api/...`). Each screen starts working on the day your
backend provides its endpoints. Section 2 is the **contract**: the exact URLs, request
bodies and JSON responses the React app expects. If your responses match it, the screens work
without touching any frontend code.

---

## 0. Before you start

1. **Roll your Stripe secret key.** `CheckoutForm.js` had a Stripe *secret* key (`sk_test_…`)
   in a comment. I removed it, but it's still in the git history, so treat it as leaked:
   Stripe dashboard → Developers → API keys → roll the secret key. The secret key only ever
   goes in the backend's `STRIPE_SECRET` environment variable, never in the frontend.
2. **Pick one Cloudinary account.** `NewProduct.js` and `EditProductPage.js` used different
   Cloudinary accounts (`dsp3ajdfq` and `dfj9gqgd3`). `.env` now uses `dsp3ajdfq` for both.
   On Day 10 the backend's `CLOUDINARY_NAME`, key and secret must be for the **same** account,
   or it can't delete images. Change `REACT_APP_CLOUDINARY_*` in `.env` if you use the other one.
3. **Reinstall packages:** run `npm install` in `ecomm_frontend/` (`socket.io-client` was
   removed and `@stomp/stompjs` added).
4. **Log in again** once your backend has login. Data saved in the browser by the old version is
   ignored now, because the storage key changed.

---

## 1. Which screen works after which backend day

| Screen | Backend endpoints it needs | Works after |
|---|---|---|
| Home, categories, product page | `GET /api/products...` | ✅ Day 2 (done) |
| Admin: product list, create, edit, delete | `GET/POST/PUT/DELETE /api/products...` | ✅ Day 2 (done) |
| Signup, login (email + password) | `POST /api/auth/signup`, `/api/auth/login` | Day 3 |
| Add to cart, cart page, navbar cart count | `/api/cart/items...` | Day 4 |
| Checkout (without paying), "My orders" | `POST /api/orders`, `GET /api/orders/me` | Day 5 |
| Admin: orders tab (mark shipped, view items), clients tab | `GET /api/orders`, `PATCH /api/orders/{id}/status`, `GET /api/users` | Day 5 |
| Notification list in the bell (saved ones) + "mark read" | `notifications` in the user JSON, `PATCH /api/users/me/notifications/read` | Day 5 (list) / Day 8 (`/me` URL) |
| Requests carry the JWT; logout on 401 | `Authorization: Bearer` accepted | Day 8 |
| Admin-only actions return 403 for normal users | URL rules | Day 9 |
| Real card payment | `clientSecret` from `POST /api/orders`, `POST /api/orders/{id}/confirm` | Day 10 |
| Removing an uploaded image in the product form | `DELETE /api/images?publicId=...` | Day 10 |
| Live notifications (no refresh) | WebSocket `/ws` with STOMP | Day 11 |
| "Continue with Google" | `/oauth2/authorization/google`, redirect to `/oauth2/redirect?token=` | Day 12 |

---

## 2. API contract the frontend expects

### 2.1 General rules

- **Base URL:** `REACT_APP_API_URL` in `ecomm_frontend/.env` (`http://localhost:8080`).
- **JSON** request and response bodies. Numbers for money (`BigDecimal` serializes as a number).
  Dates are ISO-8601 strings (`"2026-12-18T10:15:30Z"`, the default for `Instant`).
- **Errors:** any 4xx/5xx with a `ProblemDetail` body. The frontend shows `detail`:
  ```json
  { "title": "Unauthorized", "status": 401, "detail": "Invalid email or password" }
  ```
- **Who is calling:**
  - Before Day 8 (login returns no token) every request has a header **`X-User-Id: <id>`**.
    Read it on Days 4–7 to know the user.
  - From Day 8 on, every request has **`Authorization: Bearer <JWT>`** and `X-User-Id`
    is no longer sent. The backend must then **ignore** `X-User-Id`.
- **401** from any endpoint except `/api/auth/*` makes the frontend log the user out.
- **CORS:** allow origin `http://localhost:3001`, methods `GET, POST, PUT, PATCH, DELETE, OPTIONS`,
  headers `Authorization, Content-Type, X-User-Id`. **Add `X-User-Id` to `CorsConfig` on Day 4**,
  or the browser blocks the cart requests.

### 2.2 JSON shapes

**User** (login, signup, `GET /api/users/me`):
```json
{
  "id": 7,
  "name": "Rohit",
  "email": "rohit@example.com",
  "isAdmin": false,
  "cart": { "items": [], "count": 0, "total": 0 },
  "notifications": [
    { "id": 11, "message": "Order 3 shipped", "read": false, "createdAt": "2026-12-18T11:00:00Z" }
  ]
}
```
The field must be named `isAdmin`. A Java record component `boolean isAdmin` serializes like
that. Never include the password.

**Auth response** (signup → `201`, login → `200`):
```json
{ "token": "eyJhbGciOi...", "user": { ...User... } }
```
On Days 3–7 send `"token": null`. From Day 8, a real JWT.

**Cart** (every cart endpoint returns it):
```json
{
  "items": [
    { "productId": 1, "name": "Galaxy S24", "price": 899.00,
      "image": "https://res.cloudinary.com/.../a.jpg", "quantity": 2, "subtotal": 1798.00 }
  ],
  "count": 2,
  "total": 1798.00
}
```
`count` is the sum of quantities (the navbar badge). `image` is the product's first picture.
`price` comes from the database.

**Order** (`GET /api/orders/me`, `GET /api/orders`, status change, confirm):
```json
{
  "id": 3,
  "status": "PENDING",
  "total": 1798.00,
  "address": "12 MG Road",
  "country": "India",
  "createdAt": "2026-12-18T10:15:30Z",
  "owner": { "id": 7, "name": "Rohit", "email": "rohit@example.com" },
  "items": [
    { "productId": 1, "name": "Galaxy S24", "image": "https://...", "price": 899.00,
      "quantity": 2, "subtotal": 1798.00 }
  ]
}
```
`status` is one of `PENDING`, `PAID`, `SHIPPED`, `CANCELLED`. `price` here is the unit price
**at the time of the order** (`order_items.unit_price`).

**Create-order response** (`POST /api/orders` → `201`):
```json
{ "orderId": 3, "clientSecret": null }
```
`clientSecret` is `null` until Day 10. The frontend then places the order without paying.
From Day 10 it's the Stripe PaymentIntent's client secret.

**Admin user list item** (`GET /api/users`):
```json
{ "id": 7, "name": "Rohit", "email": "rohit@example.com", "orderCount": 2 }
```

**Product** (unchanged since Day 2):
```json
{ "id": 1, "name": "Galaxy S24", "description": "...", "price": 899.00, "category": "phones",
  "pictures": [ { "url": "https://...", "publicId": "abc123" } ] }
```

### 2.3 Endpoints

| Method | URL | Request body | Response | Called from |
|---|---|---|---|---|
| POST | `/api/auth/signup` | `{ name, email, password }` | `201` Auth response · `409` duplicate email · `400` validation | `Signup.js` |
| POST | `/api/auth/login` | `{ email, password }` | `200` Auth response · `401` "Invalid email or password" | `Login.js` |
| GET | `/api/users/me` | – | User | `OAuth2RedirectPage.js` |
| PATCH | `/api/users/me/notifications/read` | – | `204` | `Navigation.js` (bell opened) |
| GET | `/api/users` | – | `[ admin user list item ]` | `ClientsAdminPage.js` |
| GET | `/api/products` · `?category=phones` | – | `[ Product ]` | `Home.js`, `CategoryPage.js`, `DashboardProducts.js` |
| GET | `/api/products/{id}` | – | Product · `404` | `ProductPage.js`, `EditProductPage.js` |
| GET | `/api/products/{id}/similar` | – | `[ Product ]` | `ProductPage.js` |
| POST | `/api/products` | `{ name, description, price, category, pictures }` | `201` Product | `NewProduct.js` |
| PUT | `/api/products/{id}` | same as POST | Product | `EditProductPage.js` |
| DELETE | `/api/products/{id}` | – | `204` | `DashboardProducts.js` |
| DELETE | `/api/images?publicId=abc123` | – | `204` | `NewProduct.js`, `EditProductPage.js` |
| POST | `/api/cart/items` | `{ productId, quantity }` (adds to existing quantity) | Cart | `ProductPage.js` |
| PATCH | `/api/cart/items/{productId}` | `{ quantity }` (new quantity; `0` removes) | Cart | `CartPage.js` (+/−) |
| DELETE | `/api/cart/items/{productId}` | – | Cart | `CartPage.js` (× and − at 1) |
| POST | `/api/orders` | `{ address, country }` | `201` Create-order response | `CheckoutForm.js` |
| POST | `/api/orders/{id}/confirm` | – | Order (now `PAID`; cart emptied on the server) | `CheckoutForm.js` |
| GET | `/api/orders/me` | – | `[ Order ]` newest first | `OrdersPage.js` |
| GET | `/api/orders` | – | `[ Order ]` newest first | `OrdersAdminPage.js` |
| PATCH | `/api/orders/{id}/status` | `{ "status": "SHIPPED" }` | Order | `OrdersAdminPage.js` |

Notes:
- The image delete uses a **query parameter**, not `/api/images/{publicId}`. Cloudinary ids can
  contain `/` (folders), which breaks path variables. In Spring: `@DeleteMapping` + `@RequestParam String publicId`.
- The admin orders tab shows "Mark as shipped" for `PENDING` and `PAID` orders. Your backend
  decides what's allowed: answer `409` with a `detail` to refuse, and the page shows that message.
- After a failed card payment the PENDING order stays. Clicking Pay again creates a new order.
  Reusing the open PENDING order instead is a Day 10 improvement you can choose.

### 2.4 WebSocket (Day 11)

- **Endpoint:** `ws://localhost:8080/ws`, a plain WebSocket. In `WebSocketConfig`:
  `registry.addEndpoint("/ws").setAllowedOrigins("http://localhost:3001")`, **without** `.withSockJS()`.
- The client sends `Authorization: Bearer <JWT>` in the STOMP **CONNECT** frame headers.
  Read it in a `ChannelInterceptor` and set the user, so `convertAndSendToUser` works.
- **Subscriptions:**
  - every user: `/user/queue/notifications` (for example "Order 3 shipped")
  - admins only: `/topic/admin/orders` (for example "New order from Rohit")
- **Message body:** a notification JSON `{ id, message, read, createdAt }`. Save it to the
  database first, so it's also in `notifications` on the next login.

### 2.5 Google login (Day 12)

- The button links to `http://localhost:8080/oauth2/authorization/google` (Spring's default).
- On success, your `OAuth2SuccessHandler` redirects to
  `http://localhost:3001/oauth2/redirect?token=<JWT>`.
- On failure, redirect to `http://localhost:3001/oauth2/redirect?error=<message>`
  (URL-encoded). The page shows the message.
- The page then calls `GET /api/users/me` with that token and logs the user in.

---

## 3. Changes by file

All paths are under `ecomm_frontend/`. "Day 1/2" = changed earlier; everything else was changed now.

### Config and packages

| File | Changes |
|---|---|
| `.env` | Day 1: added `REACT_APP_API_URL`. Day 2: points at `http://localhost:8080`. Now: added `REACT_APP_STRIPE_PUBLISHABLE_KEY`, `REACT_APP_CLOUDINARY_CLOUD_NAME`, `REACT_APP_CLOUDINARY_UPLOAD_PRESET` (moved out of the code). Public values only. |
| `.gitignore` | Day 1: new (`node_modules`, `build`, `.env.local`). |
| `package.json`, `package-lock.json` | Removed `socket.io-client`, added `@stomp/stompjs`. |
| `public/index.html` | Day 2: removed hard-coded `main.*.js`/`main.*.css` from an old build (caused a script error on every page); title "GizmoStore". |

### Data layer

| File | Changes |
|---|---|
| `src/services/appApi.js` | Day 1: base URL from `.env`. Day 2: product endpoints moved to `/api/products` (PUT for update, `deleteProduct(id)`). Now: **auth** → `/api/auth/signup` and `/api/auth/login`; **cart** → `addToCart({productId, quantity})`, new `updateCartItem({productId, quantity})` (replaces `increaseCartProduct`/`decreaseCartProduct`), `removeFromCart(productId)`; **orders** → `createOrder({address, country})`, new `confirmOrder(orderId)`; adds `Authorization: Bearer` (or `X-User-Id` before a token exists) to every request; logs out on 401 (except `/api/auth/*`). No request sends `userId` or prices anymore. |
| `src/axios.js` | Day 1: base URL from `.env`. Now: request interceptor adds the same `Authorization` / `X-User-Id` header; response interceptor logs out on 401. |
| `src/features/userSlice.js` | Login/signup store `{...user, token}` from `{token, user}`. Cart endpoints set `state.cart`. `confirmOrder` empties the cart. New `setUser` (Google login). Notifications use `read: true/false` instead of `status: "unread"`. |
| `src/features/productSlice.js` | Day 2: create/update/delete change one product in the list instead of replacing it. |
| `src/store.js` | Fixed `blackList` → `blacklist` (the typo saved the API cache and products to localStorage). Storage key `root` → `gizmostore`, so data saved by the old version is ignored. |
| `src/orderStatus.js` | **New.** Badge color/label for `PENDING`, `PAID`, `SHIPPED`, `CANCELLED`; `itemCount(order)`. |

### App and routes

| File | Changes |
|---|---|
| `src/App.js` | socket.io replaced by STOMP over WebSocket: connects to `/ws` with the JWT, subscribes to `/user/queue/notifications` (and `/topic/admin/orders` for admins), reconnects automatically, disconnects on logout. Fixes the old bug where the effect captured `user` once and crashed or missed notifications after login. New route `/oauth2/redirect`. |

### Pages

| File | Changes |
|---|---|
| `src/pages/Login.js` | Shows `error.data.detail`; "Continue with Google" button. |
| `src/pages/Signup.js` | "Confirm password" field (checked before sending); `minLength` 8; shows `error.data.detail`; Google button. |
| `src/pages/OAuth2RedirectPage.js` | **New.** Reads `?token=` or `?error=`, loads `/api/users/me` with the token, logs in, goes home. |
| `src/pages/Home.js` | Day 2: `/api/products`. Now: lint fix (`dispatch` dependency). |
| `src/pages/CategoryPage.js` | Day 2: `/api/products?category=` (`all` = no filter); `_id` → `id`. |
| `src/pages/ProductPage.js` | Day 2: loads product and `/similar` separately; "Product not found" on 404; `_id` → `id`. Now: the quantity dropdown actually works; "Add to cart" sends only `{productId, quantity}`; image `alt`. |
| `src/pages/CartPage.js` | Renders `user.cart.items` from the backend (name, image, price, quantity, subtotal) instead of matching ids against the product list. +/− send the new quantity, × removes. Stripe key from `.env`. |
| `src/pages/OrdersPage.js` | `GET /api/orders/me` (no user id in the URL); status labels; date from `createdAt`; items column; `$` instead of `₹`; shows the checkout result message ("Payment succeeded…"). |
| `src/pages/NewProduct.js` | Day 2: `publicId`, sends `pictures`, `https` image URLs, shows `error.data.detail`. Now: Cloudinary settings from `.env`; image delete `DELETE /api/images?publicId=`; `alt`. |
| `src/pages/EditProductPage.js` | Day 2: loads `/api/products/{id}`, same changes as `NewProduct.js`. Now: same as `NewProduct.js` (this one used a different Cloudinary account before). |

### Components

| File | Changes |
|---|---|
| `src/components/CheckoutForm.js` | **Removed the Stripe secret key** from a comment. New flow: `createOrder({address, country})` → if `clientSecret` is null (before Day 10) go to orders → else `stripe.confirmCardPayment(clientSecret)` → `confirmOrder(orderId)` → orders page with the result. Card errors (declined…) are shown. The browser no longer sends the cart or amount. |
| `src/components/Navigation.js` | Unread count from `read: false`; dates from `createdAt`; "mark read" → `PATCH /api/users/me/notifications/read`; safe when `cart` or `notifications` are missing; `key` props. |
| `src/components/GoogleLoginButton.js` | **New.** Link to `{API}/oauth2/authorization/google`. |
| `src/components/OrdersAdminPage.js` | `GET /api/orders`; "Mark as shipped" → `PATCH /api/orders/{id}/status {status:"SHIPPED"}`, replaces that order in the list, shows backend errors; modal shows `order.items` (no longer matched against the product list); status column with badges. |
| `src/components/ClientsAdminPage.js` | `GET /api/users`; new "Orders" column (`orderCount`). |
| `src/components/DashboardProducts.js` | Day 2: `deleteProduct(id)`, `_id` → `id`. Now: loads the product list itself (works after a page refresh); lint fixes. |
| `src/components/ProductPreview.js`, `SimilarProduct.js` | Day 2: `_id` → `id`. |

Not changed: `AdminDashboard.js`, `Loading.js`, `Pagination.js`, `ScrollToTop.js`,
`ToastMessage.js`, `categories.js`, `index.js`, all CSS files.

---

## 4. How this was checked

- `npm run build` compiles with **no warnings** (there were 17 before).
- Day 2 screens were tested in a browser against the real Spring backend and PostgreSQL.
- Everything else was tested in a browser (Playwright) against a fake backend that answers
  exactly as section 2 describes: 32 checks, all passing. They cover:
  - signup and login errors
  - the `X-User-Id` → `Bearer` header switch
  - add to cart with quantity, +/−/×
  - checkout without and with Stripe (Stripe.js itself was stubbed, because this sandbox can't load it)
  - orders, admin ship/view/clients
  - STOMP connect, subscribe and receive, the bell and mark-read
  - logout on 401, and Google redirect success and error

  Once your backend implements a day, try those screens for real. If something doesn't
  show up, compare your JSON with section 2 first.
