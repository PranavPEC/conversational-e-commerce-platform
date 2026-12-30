import crypto from "crypto";
import Order from "../models/order.model.js";
import { confirmCheckout } from "../utils/confirmPayment.js";
import { sendSuccess, sendError } from "../utils/apiResponse.js";

const PAID_EVENTS = ["payment.captured", "order.paid"];

// POST /payments/webhook, called by Razorpay's servers, not by a browser.
// There is no login cookie: the signature over the RAW body is the proof of who sent it.
// Any non-2xx answer makes Razorpay send the event again later.
export const razorpayWebhook = async (req, res) => {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret) return sendError(res, 503, "Webhook is not configured.");

    const signature = Buffer.from(String(req.get("x-razorpay-signature") || ""));
    if (!Buffer.isBuffer(req.body)) return sendError(res, 400, "Invalid webhook request.");
    const expected = Buffer.from(crypto.createHmac("sha256", secret).update(req.body).digest("hex"));
    if (signature.length !== expected.length || !crypto.timingSafeEqual(signature, expected)) {
        return sendError(res, 400, "Invalid webhook signature.");
    }

    try {
        const { event, payload } = JSON.parse(req.body.toString("utf8"));
        const payment = payload?.payment?.entity;

        // Razorpay reports later how a refund ended
        const refund = payload?.refund?.entity;
        if ((event === "refund.processed" || event === "refund.failed") && typeof refund?.id === "string") {
            const refundStatus = event === "refund.processed" ? "processed" : "failed";
            await Order.updateMany({ refundId: refund.id }, { $set: { refundStatus } });
            return sendSuccess(res, 200, "Event processed.");
        }

        // payment.failed is ignored on purpose: the buyer can retry inside the same window
        if (!PAID_EVENTS.includes(event) || typeof payment?.order_id !== "string") {
            return sendSuccess(res, 200, "Event ignored.");
        }

        const { outcome } = await confirmCheckout(payment.order_id, payment.id);
        if (outcome === "busy") return sendError(res, 503, "Still being confirmed, send again.");
        if (outcome === "needs_refund") console.warn(`Refund needed for Razorpay order ${payment.order_id}`);
        return sendSuccess(res, 200, "Event processed.");
    } catch (error) {
        console.error("Webhook failed:", error.message);
        return sendError(res, 500, "Internal Server Error", error.message);
    }
};
