import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({

    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    // Checkout is split one Order per seller — this is that seller
    seller: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    products: [
        {
            product: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Product",
                required: true
            },
            quantity: {
                type: Number,
                required: true,
                min: 1
            },
            // Price snapshot — store price at time of order
            // because product prices can change later
            price: {
                type: Number,
                required: true
            },
            // Title snapshot — the invoice must keep saying what was bought even if the
            // seller later renames or deletes the product. (Not required: orders placed
            // before this field existed simply don't have it.)
            title: {
                type: String
            }
        }
    ],

    totalAmount: {
        type: Number,
        required: true
    },

    address: {
        label: String,
        fullName: { type: String, required: true },
        phone: { type: String, required: true },
        line1: { type: String, required: true },
        line2: String,
        city: { type: String, required: true },
        state: { type: String, required: true },
        pincode: { type: String, required: true },
    },

    addressId: { type: mongoose.Schema.Types.ObjectId, ref: "Address" },

    status: {
        type: String,
        enum: ["pending_approval", "placed", "shipped", "delivered", "cancelled", "rejected", "return_requested", "return_approved", "return_rejected", "refunded"],
        default: "pending_approval"
    },

    returnReason: {
        type: String
    },

    deliveredAt: {
        type: Date
    },

    // pending  = checkout started, not paid yet (stock is held for a while)
    // paid     = payment confirmed
    // failed   = payment verification failed
    // expired  = never paid in time, or the buyer abandoned it; stock was released
    paymentStatus: {
        type: String,
        enum: ["pending", "paid", "failed", "expired"],
        default: "pending"
    },

    // Step 12 — Razorpay
    razorpayOrderId: {
        type: String
    },

    razorpayPaymentId: {
        type: String
    },
    subtotal: { type: Number, required: true },
    discountAmount: { type: Number, default: 0 },
    couponCode: { type: String },
    couponId: { type: mongoose.Schema.Types.ObjectId, ref: "Coupon" },

    // True while this order's units are taken off the product's stock.
    // Releasing stock flips it to false first, so stock is never restored twice.
    stockReserved: { type: Boolean, default: false },

    // When an unpaid checkout stops holding stock
    reservationExpiresAt: { type: Date },

    // Stop /verify and the webhook from processing one payment twice (set on the checkout's first order)
    paymentClaimedAt: { type: Date },
    paymentConfirmedAt: { type: Date },

    // Money going back to the buyer (empty until a refund is attempted)
    refundStatus: { type: String, enum: ["processing", "pending", "processed", "failed"] },
    refundId: { type: String },
    refundAmount: { type: Number },
    refundStartedAt: { type: Date },
    refundAttempts: { type: Number, default: 0 },

    // Payment was taken but the goods were no longer available: needs a refund
    needsRefund: { type: Boolean, default: false },

}, { timestamps: true });

// Indexes for the queries the app runs constantly
orderSchema.index({ seller: 1, createdAt: -1 });
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ razorpayOrderId: 1 });
orderSchema.index({ paymentStatus: 1, stockReserved: 1, reservationExpiresAt: 1 });

const Order = mongoose.model("Order", orderSchema);
export default Order;