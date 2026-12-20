import express from "express";
import {
    addToCart,
    getCart,
    updateCartItem,
    removeCartItem,
    clearCart,
    applyCoupon,
    removeCoupon,
} from "../controllers/cart.controller.js";
import { checkAuth } from "../middleware/checkAuth.user.js";

// Mounted at /api/v1/cart. The cart is one per-user resource; "items" and "coupon" live inside it.
const cartRouter = express.Router();

cartRouter.get("/", checkAuth, getCart);
cartRouter.post("/items", checkAuth, addToCart);
cartRouter.patch("/items/:productId", checkAuth, updateCartItem);
cartRouter.delete("/items/:productId", checkAuth, removeCartItem);
cartRouter.delete("/items", checkAuth, clearCart);
cartRouter.put("/coupon", checkAuth, applyCoupon);
cartRouter.delete("/coupon", checkAuth, removeCoupon);

export default cartRouter;
