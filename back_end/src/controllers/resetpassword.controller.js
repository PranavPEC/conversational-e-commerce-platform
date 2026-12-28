import bcryptjs from "bcryptjs";
import User from "../models/user.model.js";
import { areStrings, isValidPassword } from "../utils/validations.js";
import { hashSecret } from "../utils/secrets.js";
import { clearVerificationCode } from "../utils/emailVerification.js";
import { sendSuccess, sendError } from "../utils/apiResponse.js";

export const resetPassword = async (req, res) => {
    try {

        const { resetToken, newPassword } = req.body;

        // ── Required Fields Validation ──
        if (!resetToken || !newPassword) {
            return sendError(res, 400, "Please provide complete information.");
        }
        if (!areStrings(resetToken, newPassword)) {
            return sendError(res, 400, "Invalid input.");
        }

        // ── Password Validation ──
        const passwordError = isValidPassword(newPassword);

        if (passwordError) {
            return sendError(res, 400, passwordError);
        }

        // ── Find User Using Reset Token ──
        // Look the user up by the fingerprint of the token (that is all the database holds).
        const user = await User.findOne({ resetToken: hashSecret(resetToken) });

        if (!user) {
            return sendError(res, 404, "Invalid or expired reset session.");
        }

        // ── Check Reset Token Expiry ──
        if (new Date() > user.resetTokenExpiry) {

            user.resetToken = undefined;
            user.resetTokenExpiry = undefined;

            await user.save();

            return sendError(res, 400, "Reset session has expired. Please start again.");
        }

        // ── Hash New Password ──
        const hashedPassword = await bcryptjs.hash(newPassword, 10);

        user.password = hashedPassword;

        // ── Clear Reset Token ──
        user.resetToken = undefined;
        user.resetTokenExpiry = undefined;

        // Getting here took a code emailed to this address, so whoever did it controls the mailbox. For an account
        // that was still waiting for verification that is the proof it needed (and the password they just chose
        // replaces whatever the person who first registered the address had set).
        if (user.emailVerified === false) {
            user.emailVerified = true;
            clearVerificationCode(user);
        }

        await user.save();

        return sendSuccess(res, 200, "Password updated successfully.");

    } catch (error) {

        console.error(error);
        return sendError(res, 500, "Internal Server Error", error.message);

    }
};