import express from "express";
import {
    createProduct,
    getAllProducts,
    getProductById,
    updateProduct,
    deleteProduct
} from "../controllers/product.controller.js";
import { checkAuth } from "../middleware/checkAuth.user.js";
import { upload } from "../middleware/multer.js";
import { checkSeller } from "../middleware/checkSeller.middleware.js";
import { validateObjectId } from "../middleware/validateObjectId.middleware.js";
import { rejectOperatorKeys } from "../middleware/rejectOperatorKeys.js";

// Mounted at /api/v1/products. The seller's own list lives at GET /api/v1/seller/products
// (seller.route.js), so nothing static sits next to "/:id" here any more.
const productRouter = express.Router();

// Public — anyone can browse products
productRouter.get("/", getAllProducts);
productRouter.get("/:id", validateObjectId(), getProductById);

// Seller routes — must be logged in AND be a seller
productRouter.post("/", checkAuth, checkSeller, upload.single("image"), rejectOperatorKeys, createProduct);
productRouter.patch("/:id", checkAuth, checkSeller, validateObjectId(), upload.single("image"), rejectOperatorKeys, updateProduct);
productRouter.delete("/:id", checkAuth, checkSeller, validateObjectId(), deleteProduct);

export default productRouter;
