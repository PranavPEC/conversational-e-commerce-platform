import express from "express";
import {
    getUserOrders,
    getOrderById,
    updateOrderStatus,
    cancelOrder,
    requestReturn,
    downloadInvoice
} from "../controllers/order.controller.js";
import { checkAuth } from "../middleware/checkAuth.user.js";
import { checkSeller } from "../middleware/checkSeller.middleware.js";
import { validateObjectId } from "../middleware/validateObjectId.middleware.js";

// Mounted at /api/v1/orders. The seller's list is GET /api/v1/seller/orders (seller.route.js).
// (POST /orders was removed earlier: it created orders without payment.
//  Orders are created only by the Razorpay flow, see POST /payments/orders.)
const orderRouter = express.Router();

// Buyer routes
orderRouter.get("/", checkAuth, getUserOrders);
orderRouter.get("/:id", checkAuth, validateObjectId(), getOrderById);
orderRouter.get("/:id/invoice", checkAuth, validateObjectId(), downloadInvoice);
// Cancel / return are actions, not edits: POST on a verb sub-path of the order.
orderRouter.post("/:id/cancel", checkAuth, validateObjectId(), cancelOrder);
orderRouter.post("/:id/return", checkAuth, validateObjectId(), requestReturn);

// Seller route (ownership + status-transition checks happen inside the controller)
orderRouter.patch("/:id/status", checkAuth, checkSeller, validateObjectId(), updateOrderStatus);

export default orderRouter;
