import Razorpay from "razorpay";
import Order from "../models/order.model.js";

const STALE_MS = 5 * 60 * 1000;   // a "processing" refund older than this was interrupted
const RETRY_AFTER_MS = 60 * 60 * 1000;  // wait an hour between automatic retries
const MAX_AUTO_ATTEMPTS = 24;           // then give up (about a day)

let client;
const razorpay = () =>
    (client ??= new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
    }));

// Send back the money for ONE order (one seller's share of a payment). Never throws.
// Returns "done" | "nothing" (no online payment to return) | "busy" | "failed"
export const refundOrder = async (orderId) => {
    let order;
    let step = "claiming the order";
    try {
        // Claim first, so two clicks (or a click and the retry job) cannot both refund
        order = await Order.findOneAndUpdate(
            {
                _id: orderId,
                paymentStatus: "paid",
                razorpayPaymentId: { $ne: null },
                $or: [
                    { refundStatus: { $in: [null, "failed"] } },
                    { refundStatus: "processing", refundStartedAt: { $lt: new Date(Date.now() - STALE_MS) } },
                ],
            },
            { $set: { refundStatus: "processing", refundStartedAt: new Date() }, $inc: { refundAttempts: 1 } },
            { returnDocument: "after" }
        );

        if (!order) {
            const current = await Order.findById(orderId);
            if (current?.refundStatus === "processing") return "busy";
            return ["pending", "processed"].includes(current?.refundStatus) ? "done" : "nothing";
        }

        const paymentId = order.razorpayPaymentId;

        // If an earlier attempt reached Razorpay but we never saved the answer, reuse that refund
        step = "listing earlier refunds";
        const earlier = await razorpay().payments.fetchMultipleRefund(paymentId, { count: 100 });
        let refund = earlier.items.find(
            (r) => r.notes?.orderId === String(order._id) && r.status !== "failed"
        );

        if (!refund) {
            step = "reading the payment";
            const payment = await razorpay().payments.fetch(paymentId);
            // Never ask for more than is left (per-seller rounding can differ by a paisa)
            const amount = Math.min(
                Math.round(order.totalAmount * 100),
                payment.amount - (payment.amount_refunded || 0)
            );
            if (amount <= 0) {
                // Already refunded in full outside the app (e.g. from the Razorpay dashboard)
                await Order.updateMany({ _id: order._id }, { $set: { refundStatus: "processed" } });
                return "done";
            }
            step = `refunding ${amount} paise`;
            refund = await razorpay().payments.refund(paymentId, {
                amount,
                notes: { orderId: String(order._id) },
            });
        }

        await Order.updateMany(
            { _id: order._id },
            {
                $set: {
                    refundId: refund.id,
                    refundAmount: refund.amount / 100,
                    refundStatus: refund.status === "processed" ? "processed" : "pending",
                },
            }
        );
        return "done";
    } catch (error) {
        console.error(`Refund failed for order ${orderId} while ${step} (${order?.razorpayPaymentId}):`, error.error?.description || error.message);
        if (order) {
            await Order.updateMany({ _id: orderId }, { $set: { refundStatus: "failed" } }).catch(() => {});
        }
        return "failed";
    }
};

// Background job: retry refunds that failed or were interrupted.
// Only orders where a refund was already attempted, so old orders are never refunded by surprise.
export const retryFailedRefunds = async () => {
    const orders = await Order.find({
        refundStatus: { $in: ["failed", "processing"] },
        refundAttempts: { $lt: MAX_AUTO_ATTEMPTS },
        refundStartedAt: { $lt: new Date(Date.now() - RETRY_AFTER_MS) },
        $or: [{ status: { $in: ["cancelled", "rejected", "refunded"] } }, { needsRefund: true }],
    }).limit(20);

    for (const order of orders) await refundOrder(order._id);
};
