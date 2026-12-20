import express from "express";
import { addToWishlist, getUserWishlist, removeFromWishlist } from "../controllers/wishlist.controller.js";
import { checkAuth } from "../middleware/checkAuth.user.js";

// Mounted at /api/v1/wishlist. One wishlist per user; "items" are what is inside it.
const wishlistRouter = express.Router();

wishlistRouter.get("/", checkAuth, getUserWishlist);
wishlistRouter.post("/items", checkAuth, addToWishlist);
wishlistRouter.delete("/items/:productId", checkAuth, removeFromWishlist);

export default wishlistRouter;
