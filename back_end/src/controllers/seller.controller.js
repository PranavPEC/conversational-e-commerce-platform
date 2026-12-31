import mongoose from "mongoose";
import Product from "../models/user.product.js";
import Order from "../models/order.model.js";
import User from "../models/user.model.js"
import uploadOnCloudinary, { UploadError } from "../config/cloudinary.js"
import { sendSuccess, sendError } from "../utils/apiResponse.js";
import { emitSellerApplicationSubmitted } from "../socket/emitters.js";
import { maskAadhaar, toPrivateRef } from "../utils/kyc.js";

export const getSellerDashboardStats = async (req, res) => {
    try {
        const sellerObjectId = new mongoose.Types.ObjectId(req.userId);

        const [
            totalProducts,
            totalOrders,
            totalRevenueResult,
            pendingApprovals,
            ordersByStatusResult,
            revenueOverTimeResult,
            topProductsResult,
            lowStockProducts,
        ] = await Promise.all([
            Product.countDocuments({ seller: req.userId }),
            Order.countDocuments({ seller: req.userId, paymentStatus: "paid" }),
            Order.aggregate([
                { $match: { seller: sellerObjectId, paymentStatus: "paid" } },
                { $group: { _id: null, total: { $sum: "$totalAmount" } } },
            ]),
            Order.countDocuments({ seller: req.userId, status: "pending_approval", paymentStatus: "paid" }),
            Order.aggregate([
                { $match: { seller: sellerObjectId, paymentStatus: "paid" } },
                { $group: { _id: "$status", count: { $sum: 1 } } },
            ]),
            Order.aggregate([
                { $match: { seller: sellerObjectId, paymentStatus: "paid" } },
                {
                    $group: {
                        _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
                        revenue: { $sum: "$totalAmount" },
                    },
                },
                { $sort: { _id: 1 } },
                { $project: { _id: 0, month: "$_id", revenue: 1 } },
            ]),
            Order.aggregate([
                { $match: { seller: sellerObjectId, paymentStatus: "paid" } },
                { $unwind: "$products" },
                { $group: { _id: "$products.product", unitsSold: { $sum: "$products.quantity" } } },
                { $sort: { unitsSold: -1 } },
                { $limit: 5 },
            ]),
            Product.find({ seller: req.userId, stock: { $lte: 5 } }, "title stock")
                .sort({ stock: 1 })
                .limit(5),
        ]);

        const productIds = topProductsResult.map(item => item._id).filter(Boolean);
        const products = await Product.find({ _id: { $in: productIds } }, "title");
        const productTitleById = products.reduce((map, product) => {
            map[product._id.toString()] = product.title;
            return map;
        }, {});

        const summary = {
            totalProducts,
            totalOrders,
            totalRevenue: totalRevenueResult[0]?.total || 0,
            pendingApprovals,
        };

        const ordersByStatus = ordersByStatusResult.map(item => ({
            status: item._id,
            count: item.count,
        }));

        const revenueOverTime = revenueOverTimeResult.slice(-12).map(item => ({
            month: item.month,
            revenue: item.revenue,
        }));

        const topProducts = topProductsResult.map(item => ({
            productId: item._id,
            title: productTitleById[item._id?.toString()] || "Deleted Product",
            unitsSold: item.unitsSold,
        }));

        return sendSuccess(res, 200, "Seller Dashboard Stats Fetched Successfully.", {
            summary,
            ordersByStatus,
            revenueOverTime,
            topProducts,
            lowStockProducts,
        });

    } catch (error) {
        console.error(error);
        return sendError(res, 500, "Internal Server Error", error.message);
    }
};

export const submitSellerKycDocuments = async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return sendError(res, 404, "User not found");
    }
    if (user.role !== "seller") {
      return sendError(res, 403, "Only seller accounts can submit KYC documents.");
    }

    const { aadharNumber, panNumber, gstin } = req.body;
    if (!aadharNumber || !panNumber) {
      return sendError(res, 400, "Aadhar and PAN numbers are required.");
    }
    if (!/^\d{12}$/.test(String(aadharNumber)) || !/^[A-Z]{5}\d{4}[A-Z]$/i.test(String(panNumber))) {
      return sendError(res, 400, "Enter a valid 12-digit Aadhar number and PAN number.");
    }
    if (!req.files?.aadharImage || !req.files?.panImage) {
      return sendError(res, 400, "Aadhar and PAN card images are required.");
    }

    // Both uploads must succeed, otherwise nothing is saved (a failure throws UploadError).
    // "authenticated" = the image cannot be opened by its address alone
    const urls = await Promise.all([
      uploadOnCloudinary(req.files.aadharImage[0], { type: "authenticated" }),
      uploadOnCloudinary(req.files.panImage[0], { type: "authenticated" }),
    ]);
    const [aadharImage, panImage] = urls.map(toPrivateRef);
    if (!aadharImage || !panImage) throw new UploadError();

    user.sellerDocuments = {
      aadharNumber: maskAadhaar(aadharNumber),
      aadharImage,
      panNumber,
      panImage,
      gstin: gstin || undefined,
      submittedAt: new Date(),
    };
    await user.save();

    // Let any admin who is online see the new application live
    emitSellerApplicationSubmitted({ sellerId: user._id, name: user.name });

    return sendSuccess(res, 200, "KYC documents submitted. Awaiting admin review.", {
      sellerDocuments: user.sellerDocuments,
    });
  } catch (error) {
    if (error instanceof UploadError) {
      return sendError(res, 502, error.message);
    }
    console.error(error);
    return sendError(res, 500, "Internal Server Error", error.message);
  }
};