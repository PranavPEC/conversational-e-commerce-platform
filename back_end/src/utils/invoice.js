// utils/invoice.js
//
// WHAT goes on an invoice (the data). HOW it is drawn lives in utils/invoicePdf.js.
// Pure functions only: no database, no Express — so they are easy to test and to reuse.

// ── Which orders can have an invoice ──
// An invoice exists once the seller has accepted a PAID order and the sale still stands.
//   pending_approval                  -> the seller has not accepted yet
//   cancelled / rejected / refunded   -> the sale was reversed
export const INVOICE_STATUSES = [
    "placed",
    "shipped",
    "delivered",
    "return_requested",
    "return_approved",
    "return_rejected",
];

// null when an invoice may be issued, otherwise the message for the buyer
export const getInvoiceBlockReason = (order) => {
    if (order.paymentStatus !== "paid") {
        return "Invoice is available only for paid orders.";
    }
    if (order.status === "pending_approval") {
        return "Invoice will be available once the seller accepts your order.";
    }
    if (!INVOICE_STATUSES.includes(order.status)) {
        return `Invoice is not available for an order that is ${String(order.status).replace(/_/g, " ")}.`;
    }
    return null;
};

// ── Dates: always India time ──
// Payments are in INR through Razorpay, and a server running in UTC would print the
// previous day for every order placed between 00:00 and 05:30 IST.
const INVOICE_TIME_ZONE = "Asia/Kolkata";

const datePartsInIndia = (date) => {
    const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: INVOICE_TIME_ZONE,
        day: "2-digit",
        month: "short",
        year: "numeric",
    }).formatToParts(new Date(date));
    const pick = (type) => parts.find((part) => part.type === type).value;
    return { day: pick("day"), month: pick("month"), year: pick("year") };
};

const MONTH_NUMBERS = { Jan: "01", Feb: "02", Mar: "03", Apr: "04", May: "05", Jun: "06", Jul: "07", Aug: "08", Sep: "09", Oct: "10", Nov: "11", Dec: "12" };

// "11 Dec 2026"
export const formatInvoiceDate = (date) => {
    const { day, month, year } = datePartsInIndia(date);
    return `${day} ${month} ${year}`;
};

// ── Invoice number ──
// Made from the order itself, so there is nothing extra to store and the same order always
// gives the same number:  INV-<date in India>-<last 6 characters of the order id>
//   e.g. INV-20261211-A1B2C3
export const buildInvoiceNumber = (order) => {
    const { day, month, year } = datePartsInIndia(order.createdAt);
    const suffix = order._id.toString().slice(-6).toUpperCase();
    return `INV-${year}${MONTH_NUMBERS[month]}${day}-${suffix}`;
};

// ── Money: always INR ──
// This is what Razorpay actually charged. The "AED" figures the Arabic UI shows are a
// display-only conversion and must never appear on an invoice.
const moneyFormatter = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

// "INR" in words rather than the rupee sign: the standard PDF fonts have no rupee glyph.
export const formatInr = (amount) => `INR ${moneyFormatter.format(Number(amount) || 0)}`;

// ── Text the PDF can draw ──
// The built-in PDF fonts cover Western (Latin) text only. A name or product title in Arabic,
// Hindi, an emoji, ... would print as garbage, so each unsupported run becomes a single "?".
// Also collapses newlines / tabs / repeated spaces into single spaces.
const WIN_ANSI_EXTRAS = new Set("€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ");

export const toPdfText = (value) => {
    const text = String(value ?? "").replace(/\s+/g, " ").trim();
    let result = "";
    let lastWasUnsupported = false;

    for (const character of text) {   // iterates whole characters, so an emoji counts once
        const code = character.codePointAt(0);
        const supported =
            (code >= 0x20 && code <= 0x7e) ||
            (code >= 0xa0 && code <= 0xff) ||
            WIN_ANSI_EXTRAS.has(character);

        if (supported) {
            result += character;
            lastWasUnsupported = false;
        } else if (!lastWasUnsupported) {
            result += "?";
            lastWasUnsupported = true;
        }
    }
    return result;
};

// ── Order -> plain invoice data ──
// `order` must have `seller` (name), `user` (name, email) and `products.product` (title)
// populated. Item titles come from the copy saved on the order when it was placed; orders
// from before that existed fall back to the product's current title, and then to a generic
// label if the product has since been deleted.
export const buildInvoiceData = (order) => {
    const address = order.address || {};

    const items = (order.products || []).map((item) => ({
        title: toPdfText(item.title || item.product?.title || "Item no longer listed"),
        quantity: item.quantity,
        unitPrice: item.price,
        amount: Math.round(item.price * item.quantity * 100) / 100,
    }));

    const cityParts = [address.city, address.state].filter(Boolean).join(", ");
    const cityLine = [cityParts, address.pincode].filter(Boolean).join(" - ");

    return {
        invoiceNumber: buildInvoiceNumber(order),
        invoiceDate: formatInvoiceDate(order.createdAt),
        orderId: order._id.toString(),
        sellerName: toPdfText(order.seller?.name || "Seller"),
        buyerName: toPdfText(order.user?.name || address.fullName || "Customer"),
        buyerEmail: toPdfText(order.user?.email || ""),
        shipTo: {
            name: toPdfText(address.fullName || ""),
            phone: toPdfText(address.phone || ""),
            lines: [address.line1, address.line2, cityLine].filter(Boolean).map(toPdfText),
        },
        items,
        subtotal: order.subtotal,
        discountAmount: order.discountAmount || 0,
        couponCode: order.couponCode ? toPdfText(order.couponCode) : null,
        total: order.totalAmount,
        paymentId: order.razorpayPaymentId ? toPdfText(order.razorpayPaymentId) : null,
    };
};
