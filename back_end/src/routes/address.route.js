import express from "express";
import {
    createAddress,
    getUserAddresses,
    updateAddress,
    deleteAddress,
    setDefaultAddress
} from "../controllers/address.controller.js";
import { checkAuth } from "../middleware/checkAuth.user.js";

// Mounted at /api/v1/addresses. The list is already scoped to the logged-in user.
const addressRouter = express.Router();

addressRouter.get("/", checkAuth, getUserAddresses);
addressRouter.post("/", checkAuth, createAddress);
addressRouter.patch("/:id", checkAuth, updateAddress);
addressRouter.delete("/:id", checkAuth, deleteAddress);
addressRouter.put("/:id/default", checkAuth, setDefaultAddress);

export default addressRouter;
