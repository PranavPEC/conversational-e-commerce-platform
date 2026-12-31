# ShopAI API

The REST API of the ShopAI backend. This file is a reference for people calling the API: the frontend, Postman, scripts.

- **Base URL:** `{SERVER}/api/v1` (for example `http://localhost:8000/api/v1`). Every path below is relative to it.
- **Version:** `v1`. A breaking change would ship as `/api/v2` next to it.
- **Outside `/api/v1`:** `GET /health` (answers `200 OK`, or `503` while the database is not connected; for hosting health checks), `GET /` (welcome message) and the Socket.io endpoint `/socket.io`.

## Conventions

- **Plural nouns, the HTTP method is the verb.** `POST /products` creates, `PATCH /products/:id` edits, `DELETE /products/:id` deletes.
- **"Mine" is implied by who is logged in.** `GET /orders` lists *your* orders, `GET /addresses` *your* addresses, `/users/me` is *you*.
- **`PATCH` changes some fields; `PUT` sets a whole thing.** `PUT /cart/coupon` sets the cart's one coupon.
- **Actions that are not an edit are a `POST` on a verb sub-path:** `POST /orders/:id/cancel`, `POST /orders/:id/return`, `POST /payments/verify`.
- **A seller's own lists live under `/seller`:** `/seller/products`, `/seller/orders`.

## Authentication

Log in with `POST /auth/login`. The server answers with an `httpOnly` cookie named `token`. Browsers must send it back, so the frontend calls the API with `withCredentials: true` and the server allows only `CLIENT_URL` as the origin. A missing, invalid or expired cookie gives `401`.

**Email verification.** A new account cannot log in until its email address is confirmed. Signup emails a 6-digit code (valid 10 minutes, 5 attempts); `POST /auth/verify-email` needs that code *and* the password chosen at signup, and logs the person in. Someone who only knows an address, or only has the code, cannot complete a signup. If a stranger registered an address first, the real owner takes it over with Forgot Password (which needs the mailbox), or by signing in with Google or Facebook (the provider has verified the address, so the stranger's password is removed). Accounts created before verification existed are trusted and log in as before.

The **Access** column below means: **Public** = no login · **Logged in** = any valid user · **Seller or admin** = an approved seller, or an admin · **Admin** = admin only.

## Responses

Every response, success or error, has the same envelope:

```json
{ "success": true,  "statusCode": 200, "message": "…", "data": { }, "error": null }
{ "success": false, "statusCode": 404, "message": "…", "data": null, "error": null }
```

Common status codes: `400` bad input (including a malformed id in the URL) · `401` not logged in · `403` logged in but not allowed · `404` not found · `413` request body too large · `429` rate limit hit · `500` server error · `502` the image storage service (Cloudinary) failed. Every error, including an unknown URL (`404`) or a malformed JSON body (`400`), uses the envelope above.

In production the `error` field is always `null`: internal details such as database messages are never sent to clients. While developing (`NODE_ENV` is not `production`) it can carry the internal message to help debugging.

**Rate limits** (per IP): every route 300 requests / 15 min, plus the stricter limits shown in the table for the sign-in routes.

## Uploads

The endpoints that take files (`POST /auth/signup`, `PATCH /users/me`, `POST /products`, `PATCH /products/:id`, `POST /seller/kyc-documents`) expect a **multipart form**. The rules:

- images only: JPEG, PNG or WebP, checked by the file's content, not just its name or label
- at most **5 MB** per image, at most 2 files per request, and only the file fields these endpoints name
- a file that breaks a rule answers `400` with a message
- if the image storage service is down the request answers `502` and **nothing is saved**: the existing profile photo or product image is kept, and no account, product or KYC application is created without its image

## Endpoints

### Auth

| Method | Path | Access | What it does |
|---|---|---|---|
| `POST` | `/auth/signup` | Public | Create an account. Multipart form; optional `profileImage` file. **Does not log in:** a 6-digit code is emailed, and the account cannot log in until it is confirmed with `POST /auth/verify-email`. The password needs 8+ characters with an upper-case letter, a lower-case letter, a number and a special character. Emails are not case-sensitive (stored in lower case); `400` if the email is already registered. *(limit 5 / hour)* |
| `POST` | `/auth/login` | Public | Body `{ email, password }`. The email is not case-sensitive. On success sets the `token` cookie. `403` with `data.emailNotVerified: true` if the address has not been verified yet (a new code is emailed). *(limit 5 / 15 min)* |
| `POST` | `/auth/logout` | Logged in | Ends the session. |
| `POST` | `/auth/verify-email` | Public | Body `{ email, password, otp }`. Confirms the address with the emailed 6-digit code AND the password chosen at signup, then logs in (sets the `token` cookie). Every kind of wrong detail gets the same answer. *(limit 10 / 15 min)* |
| `POST` | `/auth/resend-verification` | Public | Body `{ email, password }`. Emails a new code (at most one per minute). Answers the same whether or not the details match, so it cannot be used to look up addresses. *(limit 10 / 15 min)* |
| `POST` | `/auth/forgot-password` | Public | Body `{ email }`. Starts the password-reset OTP flow: a 6-digit code is emailed (valid 5 minutes; only a fingerprint of it is stored). *(limit 5 / 15 min)* |
| `POST` | `/auth/verify-otp` | Public | Body `{ email, otp }`. |
| `POST` | `/auth/reset-password` | Public | Finishes the reset flow (body fields: see `resetpassword.controller.js`). |
| `POST` | `/auth/social` | Public | Google / Facebook sign-in. Body `{ idToken }`. `403` if the provider has not verified the email address. *(limit 15 / 15 min)* |

### Current user

| Method | Path | Access | What it does |
|---|---|---|---|
| `GET` | `/users/me` | Logged in | The logged-in user's profile. |
| `PATCH` | `/users/me` | Logged in | Edit your profile. Multipart form; optional `profileImage` file. Gender can be set only once. `409` if the new email belongs to another account. |

### Cart

| Method | Path | Access | What it does |
|---|---|---|---|
| `GET` | `/cart` | Logged in | The logged-in user's cart. |
| `POST` | `/cart/items` | Logged in | Add a product. Body `{ productId, quantity }`. |
| `PATCH` | `/cart/items/:productId` | Logged in | Change the quantity. Body `{ quantity }`. |
| `DELETE` | `/cart/items/:productId` | Logged in | Remove one product from the cart. |
| `DELETE` | `/cart/items` | Logged in | Empty the cart. |
| `PUT` | `/cart/coupon` | Logged in | Apply a coupon (a cart has at most one). Body `{ code }`. |
| `DELETE` | `/cart/coupon` | Logged in | Remove the applied coupon. |

### Products

| Method | Path | Access | What it does |
|---|---|---|---|
| `GET` | `/products` | Public | Browse products. Query: `category`, `search`, `page`, `limit`, `sort`. |
| `GET` | `/products/:id` | Public | One product. |
| `POST` | `/products` | Seller or admin | Create a product. Multipart form; `image` file. |
| `PATCH` | `/products/:id` | Seller or admin | Edit a product. Multipart form; optional `image` file. |
| `DELETE` | `/products/:id` | Seller or admin | Delete a product. |

### Orders

| Method | Path | Access | What it does |
|---|---|---|---|
| `GET` | `/orders` | Logged in | Your own orders. Query: `page`, `limit`. |
| `GET` | `/orders/:id` | Logged in | One of your orders (403 if it is not yours). |
| `GET` | `/orders/:id/invoice` | Logged in | Downloads the invoice as a PDF (`Content-Disposition: attachment`). |
| `POST` | `/orders/:id/cancel` | Logged in | Cancel an order (an action, so POST on a verb sub-path). |
| `POST` | `/orders/:id/return` | Logged in | Request a return. Body `{ reason }`. |
| `PATCH` | `/orders/:id/status` | Seller or admin | Move an order to its next status. Body `{ status }`. |

### Payments

| Method | Path | Access | What it does |
|---|---|---|---|
| `POST` | `/payments/orders` | Logged in | Create the Razorpay order and reserve stock. Body `{ addressId }`. |
| `POST` | `/payments/verify` | Logged in | Verify the payment signature. Body `{ razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId }`. |
| `POST` | `/payments/webhook` | Razorpay only | Called by Razorpay's servers on `payment.captured` / `order.paid` / `refund.processed` / `refund.failed`. No cookie: proven by the `X-Razorpay-Signature` header (secret `RAZORPAY_WEBHOOK_SECRET`). Confirms the payment even if the browser never called `/verify`. |
| `POST` | `/payments/release` | Logged in | Payment window closed without paying: give the held stock back. Body `{ razorpay_order_id }`. |

### Addresses

| Method | Path | Access | What it does |
|---|---|---|---|
| `GET` | `/addresses` | Logged in | Your saved addresses. |
| `POST` | `/addresses` | Logged in | Add an address (body fields: see `address.controller.js`). |
| `PATCH` | `/addresses/:id` | Logged in | Edit an address. |
| `DELETE` | `/addresses/:id` | Logged in | Delete an address. |
| `PUT` | `/addresses/:id/default` | Logged in | Make this your default address. |

### Wishlist

| Method | Path | Access | What it does |
|---|---|---|---|
| `GET` | `/wishlist` | Logged in | Your wishlist. |
| `POST` | `/wishlist/items` | Logged in | Add a product. Body `{ productId }`. |
| `DELETE` | `/wishlist/items/:productId` | Logged in | Remove a product. |

### Coupons

| Method | Path | Access | What it does |
|---|---|---|---|
| `GET` | `/coupons` | Logged in | Coupons you created. Query: `page`, `limit`. |
| `POST` | `/coupons` | Logged in | Create a coupon. Body `{ code, discountPercent, maxDiscountAmount, minCartValue, expiryDate, usageLimit }`. |
| `PATCH` | `/coupons/:id/status` | Logged in | Activate or deactivate. Body `{ isActive }`. |
| `DELETE` | `/coupons/:id` | Logged in | Delete a coupon. |

### Admin

| Method | Path | Access | What it does |
|---|---|---|---|
| `GET` | `/admin/dashboard` | Admin | Platform statistics. |
| `GET` | `/admin/sellers` | Admin | Seller applications. |
| `PATCH` | `/admin/sellers/:id/status` | Admin | Approve or reject a seller. Body `{ status }`. |

### Seller

| Method | Path | Access | What it does |
|---|---|---|---|
| `GET` | `/seller/dashboard` | Seller or admin | Your sales statistics. |
| `GET` | `/seller/products` | Seller or admin | Your own products. Query: `page`, `limit`. |
| `GET` | `/seller/orders` | Seller or admin | Orders that contain your products. Query: `page`, `limit`. |
| `POST` | `/seller/kyc-documents` | Logged in | Upload KYC. Multipart form; files `aadharImage` and `panImage`. Only the last 4 Aadhaar digits are stored; images are private, and `GET /admin/sellers` returns links that expire after 10 minutes. |

## Refunds

Refunds are automatic, one per order: when a paid order is cancelled or rejected, when a payment arrives after the item sold out, and when a seller moves a return from `return_approved` to `refunded` (item received). In that last case a failed refund answers `502` and the status does not change. Other failed refunds are retried in the background. The order carries `refundStatus` (`processing`, `pending`, `processed`, `failed`).

## Old URLs → new URLs

Until the URL cleanup the API used un-prefixed, singular, verb-style paths. **Those paths no longer exist.** Use this table to update anything outside the repo (Postman collections, scripts).

| Old | New |
|---|---|
| `GET /` | `GET /` (unchanged, still at the root; `GET /health` was added) |
| `POST /signup` | `POST /auth/signup` |
| `POST /login` | `POST /auth/login` |
| `POST /logout` | `POST /auth/logout` |
| `GET /read/:id` | `GET /users/me` |
| `PUT /update/:id` | `PATCH /users/me` |
| `DELETE /delete/:id` | *removed* (account deletion was never used by the app and did not clean up the user's orders, products or cart) |
| `GET /getuserdata` | `GET /users/me` |
| `POST /forgot-password` | `POST /auth/forgot-password` |
| `POST /verify-otp` | `POST /auth/verify-otp` |
| `POST /reset-password` | `POST /auth/reset-password` |
| `POST /social-auth` | `POST /auth/social` |
| `POST /cart/add` | `POST /cart/items` |
| `GET /cart` | `GET /cart` |
| `PUT /cart/update` | `PATCH /cart/items/:productId` |
| `DELETE /cart/remove/:productId` | `DELETE /cart/items/:productId` |
| `DELETE /cart/clear` | `DELETE /cart/items` |
| `POST /cart/apply-coupon` | `PUT /cart/coupon` |
| `POST /cart/remove-coupon` | `DELETE /cart/coupon` |
| `GET /product/all` | `GET /products` |
| `GET /product/my-products` | `GET /seller/products` |
| `POST /product/create` | `POST /products` |
| `PUT /product/update/:id` | `PATCH /products/:id` |
| `DELETE /product/delete/:id` | `DELETE /products/:id` |
| `GET /product/:id` | `GET /products/:id` |
| `POST /payment/create-order` | `POST /payments/orders` |
| `POST /payment/verify` | `POST /payments/verify` |
| `POST /payment/release` | `POST /payments/release` |
| `GET /order/myorders` | `GET /orders` |
| `GET /order/seller/my-orders` | `GET /seller/orders` |
| `GET /order/:id` | `GET /orders/:id` |
| `GET /order/:id/invoice` | `GET /orders/:id/invoice` |
| `PUT /order/cancel/:id` | `POST /orders/:id/cancel` |
| `PUT /order/return/:id` | `POST /orders/:id/return` |
| `PUT /order/status/:id` | `PATCH /orders/:id/status` |
| `POST /coupon` | `POST /coupons` |
| `GET /coupon/my-coupons` | `GET /coupons` |
| `PUT /coupon/:id/status` | `PATCH /coupons/:id/status` |
| `DELETE /coupon/:id` | `DELETE /coupons/:id` |
| `POST /wishlist/add` | `POST /wishlist/items` |
| `GET /wishlist/mywishlist` | `GET /wishlist` |
| `DELETE /wishlist/remove/:productId` | `DELETE /wishlist/items/:productId` |
| `POST /address/add` | `POST /addresses` |
| `GET /address/myaddresses` | `GET /addresses` |
| `PUT /address/update/:id` | `PATCH /addresses/:id` |
| `DELETE /address/delete/:id` | `DELETE /addresses/:id` |
| `PUT /address/set-default/:id` | `PUT /addresses/:id/default` |
| `GET /admin/dashboard` | `GET /admin/dashboard` |
| `GET /admin/sellers` | `GET /admin/sellers` |
| `PUT /admin/sellers/:id/status` | `PATCH /admin/sellers/:id/status` |
| `GET /seller/dashboard` | `GET /seller/dashboard` |
| `POST /seller/kyc-documents` | `POST /seller/kyc-documents` |
