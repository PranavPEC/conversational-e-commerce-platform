import { sendError } from "../utils/apiResponse.js";

// ── Why this file exists: NoSQL injection ──
// A MongoDB filter can hold operators. { resetToken: { $ne: null } } does not mean "the token
// is the text $ne": it means "any user who has a token". If a client sends an OBJECT where we
// expect a string and we hand it to User.findOne({ resetToken }), the database obeys it.
//
// Nothing in this API ever expects a key that starts with "$" inside a request, so a request
// that contains one is refused here, before any controller runs.
// (Values are fine: a coupon code of "$5OFF" is just text and passes.)

const MAX_DEPTH = 20;   // nobody legitimately nests data this deep

const hasOperatorKey = (value, depth = 0) => {
    if (depth > MAX_DEPTH) return true;
    if (Array.isArray(value)) return value.some((item) => hasOperatorKey(item, depth + 1));
    if (value !== null && typeof value === "object") {
        return Object.keys(value).some(
            (key) => key.startsWith("$") || hasOperatorKey(value[key], depth + 1)
        );
    }
    return false;
};

export const rejectOperatorKeys = (req, res, next) => {
    if (hasOperatorKey(req.body) || hasOperatorKey(req.query)) {
        return sendError(res, 400, "Request contains characters that are not allowed.");
    }
    next();
};
