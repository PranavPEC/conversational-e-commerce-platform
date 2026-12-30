import Order from "../models/order.model.js";
import Cart from "../models/user.cart.js";
import Coupon from "../models/coupon.model.js";
import { reserveStock } from "./inventory.js";
import { refundOrder } from "./refund.js";
import { emitOrderCreated } from "../socket/emitters.js";

// How long one caller may work on a checkout before another may take over (it probably crashed)
const CLAIM_MS = 60 * 1000;

const loadOrders = (razorpayOrderId) =>
    Order.find({ razorpayOrderId }).sort({ _id: 1 }).populate("products.product");

const isSettled = (orders) => orders.every((o) => o.paymentStatus === "paid");

const outcomeOf = (orders) => {
    if (orders.some((o) => o.needsRefund)) return "needs_refund";
    return isSettled(orders) ? "already" : "unconfirmable";
};

// Mark a checkout as paid. The browser (/verify) and Razorpay (webhook) can both call this,
// even at the same moment. Only the one that wins the "claim" does the work.
// Call ONLY after the payment has been proven genuine by a signature.
// Returns { outcome, orders }: confirmed | already | needs_refund | busy | unconfirmable | not_found
export const confirmCheckout = async (razorpayOrderId, razorpayPaymentId) => {
    let orders = await loadOrders(razorpayOrderId);
    if (orders.length === 0) return { outcome: "not_found", orders };

    // The first order of the checkout carries the claim for all of them
    const anchor = orders[0];
    if (anchor.paymentConfirmedAt || (!anchor.paymentClaimedAt && isSettled(orders))) {
        return { outcome: outcomeOf(orders), orders };
    }

    const claimed = await Order.findOneAndUpdate(
        {
            _id: anchor._id,
            paymentConfirmedAt: null,
            $or: [{ paymentClaimedAt: null }, { paymentClaimedAt: { $lt: new Date(Date.now() - CLAIM_MS) } }],
        },
        { $set: { paymentClaimedAt: new Date() } },
        { returnDocument: "after" }
    );

    if (!claimed) {
        // Someone else is confirming right now: give them a moment to finish
        for (let attempt = 0; attempt < 15; attempt++) {
            await new Promise((resolve) => setTimeout(resolve, 200));
            orders = await loadOrders(razorpayOrderId);
            if (orders[0].paymentConfirmedAt) return { outcome: outcomeOf(orders), orders };
        }
        return { outcome: "busy", orders };
    }

    try {
        return await settle(razorpayOrderId, razorpayPaymentId, anchor._id);
    } catch (error) {
        // Let the next attempt take over at once
        await Order.updateMany({ _id: anchor._id }, { $set: { paymentClaimedAt: new Date(0) } });
        throw error;
    }
};

const settle = async (razorpayOrderId, razorpayPaymentId, anchorId) => {
    const paid = { paymentStatus: "paid", razorpayPaymentId };
    await Order.updateMany({ razorpayOrderId, paymentStatus: "pending" }, { $set: paid });

    let orders = await loadOrders(razorpayOrderId);

    // Late payment: the stock hold was already released. Try to take the stock again.
    const late = orders.filter((o) => o.paymentStatus === "expired" || o.paymentStatus === "failed");
    if (late.length > 0) {
        const lines = late.flatMap((o) =>
            o.products
                .filter((p) => p.product)
                .map((p) => ({ productId: p.product._id, quantity: p.quantity }))
        );
        const reservation = await reserveStock(lines);
        // No stock left: the money is taken, so record that it must be refunded
        const result = reservation.ok
            ? { stockReserved: true }
            : { status: "cancelled", needsRefund: true };
        await Order.updateMany({ _id: { $in: late.map((o) => o._id) } }, { $set: { ...paid, ...result } });
        orders = await loadOrders(razorpayOrderId);
    }

    const done = () =>
        Order.updateMany({ _id: anchorId }, { $set: { paymentConfirmedAt: new Date() } });

    if (orders.some((o) => o.needsRefund)) {
        await done();
        for (const order of orders.filter((o) => o.needsRefund)) await refundOrder(order._id);
        return { outcome: "needs_refund", orders };
    }

    // Count the coupon once per checkout
    const couponIds = [...new Set(orders.map((o) => o.couponId?.toString()).filter(Boolean))];
    for (const couponId of couponIds) {
        await Coupon.findByIdAndUpdate(couponId, { $inc: { usedCount: 1 } });
    }

    // Remove what was bought. Anything added to the cart since then stays.
    const cart = await Cart.findOne({ user: orders[0].user });
    if (cart) {
        const bought = new Set(
            orders.flatMap((o) => o.products.map((p) => String(p.product?._id ?? p.product)))
        );
        cart.products = cart.products.filter((item) => !bought.has(String(item.product)));
        cart.appliedCoupon = null;
        await cart.save();
    }

    await done();

    // Payment confirmed: only now should sellers hear about the new orders
    orders.forEach((order) => emitOrderCreated(order));
    return { outcome: "confirmed", orders };
};
