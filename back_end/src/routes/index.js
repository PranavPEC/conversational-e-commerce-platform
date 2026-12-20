import express from "express";
import authRouter from "./auth.route.js";
import userRouter from "./user.route.js";
import cartRouter from "./cart.route.js";
import productRouter from "./product.route.js";
import orderRouter from "./order.route.js";
import paymentRouter from "./payment.route.js";
import addressRouter from "./address.route.js";
import wishlistRouter from "./wishlist.route.js";
import adminRouter from "./admin.route.js";
import sellerRouter from "./seller.route.js";
import couponRouter from "./coupon.route.js";

// ── The API's base path, defined ONCE ──
// Every REST endpoint is served under this prefix, e.g. GET /api/v1/products.
// "api" = "this is data, not a web page"; "v1" = room to ship a v2 later without
// breaking v1 clients. The Socket.io path (/socket.io) and /health stay outside it.
export const API_BASE = "/api/v1";

// ── The whole route table ──
// Style: plural nouns, the HTTP method is the verb, "mine" is implied by who is logged in.
// Each router file starts with a comment saying what it is mounted at.
const apiRouter = express.Router();

apiRouter.use("/auth", authRouter);          // signup, login, logout, password reset, social
apiRouter.use("/users", userRouter);         // /users/me
apiRouter.use("/cart", cartRouter);          // the cart, its items and its coupon
apiRouter.use("/products", productRouter);
apiRouter.use("/orders", orderRouter);
apiRouter.use("/payments", paymentRouter);
apiRouter.use("/addresses", addressRouter);
apiRouter.use("/wishlist", wishlistRouter);
apiRouter.use("/coupons", couponRouter);
apiRouter.use("/admin", adminRouter);
apiRouter.use("/seller", sellerRouter);      // seller dashboard, KYC, own products and orders

export default apiRouter;
