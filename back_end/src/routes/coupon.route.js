import express from "express";
import { createCoupon, getMyCoupons, updateCouponStatus, deleteCoupon } from "../controllers/coupon.controller.js";
import { checkAuth } from "../middleware/checkAuth.user.js";

// Mounted at /api/v1/coupons. GET lists the coupons the logged-in seller/admin created.
const couponRouter = express.Router();

couponRouter.get("/", checkAuth, getMyCoupons);
couponRouter.post("/", checkAuth, createCoupon);
couponRouter.patch("/:id/status", checkAuth, updateCouponStatus);
couponRouter.delete("/:id", checkAuth, deleteCoupon);

export default couponRouter;
