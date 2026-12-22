import express from "express";
import { getSellerDashboardStats, submitSellerKycDocuments } from "../controllers/seller.controller.js";
import { getMyProducts } from "../controllers/product.controller.js";
import { getMySellerOrders } from "../controllers/order.controller.js";
import { checkAuth } from "../middleware/checkAuth.user.js";
import { checkSeller } from "../middleware/checkSeller.middleware.js";
import { upload } from "../middleware/multer.js";
import { rejectOperatorKeys } from "../middleware/rejectOperatorKeys.js";

// Mounted at /api/v1/seller. Everything that belongs to the seller role lives here,
// including the seller's own product and order lists.
const sellerRouter = express.Router();

sellerRouter.get("/dashboard", checkAuth, checkSeller, getSellerDashboardStats);
sellerRouter.get("/products", checkAuth, checkSeller, getMyProducts);
sellerRouter.get("/orders", checkAuth, checkSeller, getMySellerOrders);
sellerRouter.post(
  "/kyc-documents",
  checkAuth,
  upload.fields([
    { name: "aadharImage", maxCount: 1 },
    { name: "panImage", maxCount: 1 },
  ]),
  rejectOperatorKeys,
  submitSellerKycDocuments
);

export default sellerRouter;
