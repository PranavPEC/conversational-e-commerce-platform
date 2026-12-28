import User from "../models/user.model.js";
import { sendSuccess, sendError } from "../utils/apiResponse.js";
import { areStrings, normalizeEmail } from "../utils/validations.js";
import { hashSecret, safeEqual } from "../utils/secrets.js";
import { checkPassword } from "../utils/passwordCheck.js";
import { setAuthCookie } from "../utils/authCookie.js";
import { clearVerificationCode, issueVerificationCode, MAX_VERIFY_ATTEMPTS, secondsUntilResend, VERIFY_SELECT } from "../utils/emailVerification.js";

// One message for "no such account", "already verified", "wrong password" and so on, so these endpoints
// cannot be used to find out which emails are registered.
const GENERIC = "Invalid email, password or verification code.";

// Finds an account that is waiting for verification and proves the caller knows its password.
// Returns { user } on success, or { response: [status, message] } to send back.
const findPendingAccount = async (rawEmail, password) => {
    const user = await User.findOne({ email: normalizeEmail(rawEmail) }).select(VERIFY_SELECT);
    if (!user || user.provider !== "local" || user.emailVerified !== false) {
        return { response: [400, GENERIC] };
    }
    const problem = await checkPassword(user, password);
    if (problem) {
        // A lock is reported as such; a wrong password looks like every other failure.
        return { response: [problem.status === 429 ? 429 : 400, problem.status === 429 ? problem.message : GENERIC] };
    }
    return { user };
};

// POST /auth/verify-email  { email, password, otp }
// The code alone is not enough: the password chosen at signup is required too. A code that lands in
// someone's inbox because a stranger typed their address is useless to a stranger, and equally cannot be
// used to complete a signup the owner never made.
export const verifyEmail = async (req, res) => {
    try {
        const { email, password, otp } = req.body;
        if (!email || !password || !otp) {
            return sendError(res, 400, "Email, password and verification code are required.");
        }
        if (!areStrings(email, password, otp)) {
            return sendError(res, 400, "Invalid input.");
        }

        const found = await findPendingAccount(email, password);
        if (!found.user) return sendError(res, ...found.response);
        const user = found.user;

        if (!user.emailVerifyOtp || !user.emailVerifyExpiry) {
            return sendError(res, 400, "There is no active verification code. Please request a new one.");
        }
        if (user.emailVerifyExpiry < new Date()) {
            return sendError(res, 400, "This verification code has expired. Please request a new one.");
        }
        if (user.emailVerifyAttempts >= MAX_VERIFY_ATTEMPTS) {
            clearVerificationCode(user);
            await user.save();
            return sendError(res, 400, "Too many wrong attempts. Please request a new code.");
        }

        if (!safeEqual(user.emailVerifyOtp, hashSecret(otp))) {
            user.emailVerifyAttempts += 1;
            if (user.emailVerifyAttempts >= MAX_VERIFY_ATTEMPTS) {
                clearVerificationCode(user);
                await user.save();
                return sendError(res, 400, "Too many wrong attempts. Please request a new code.");
            }
            await user.save();
            return sendError(res, 400, `Invalid code. ${MAX_VERIFY_ATTEMPTS - user.emailVerifyAttempts} attempts remaining.`);
        }

        // Proven: the person holding this password also controls the mailbox.
        user.emailVerified = true;
        clearVerificationCode(user);
        await user.save();

        setAuthCookie(res, user._id);
        return sendSuccess(res, 200, "Email verified. Welcome!", {
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                sellerStatus: user.sellerStatus,
            }
        });
    }
    catch (error) {
        console.error(error);
        return sendError(res, 500, "Internal Server Error", error.message);
    }
};

// POST /auth/resend-verification  { email, password }
export const resendVerification = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return sendError(res, 400, "Email and password are required.");
        }
        if (!areStrings(email, password)) {
            return sendError(res, 400, "Invalid input.");
        }

        const SENT = "If the details are correct, a new verification code has been sent to your email.";
        const found = await findPendingAccount(email, password);
        if (!found.user) {
            // Same answer whether or not an account exists, so this cannot be used to look addresses up.
            return found.response[0] === 429 ? sendError(res, ...found.response) : sendSuccess(res, 200, SENT);
        }
        const user = found.user;

        const wait = secondsUntilResend(user);
        if (wait > 0) {
            return sendError(res, 429, `Please wait ${wait} seconds before requesting another code.`);
        }
        try {
            await issueVerificationCode(user);
        }
        catch (mailError) {
            console.error("Verification email failed:", mailError.message);
            return sendError(res, 502, "We could not send the email. Please try again in a moment.");
        }
        return sendSuccess(res, 200, SENT);
    }
    catch (error) {
        console.error(error);
        return sendError(res, 500, "Internal Server Error", error.message);
    }
};
