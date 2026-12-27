import User from "../models/user.model.js";
import { sendEmail } from "../utils/sendEmail.js";
import { sendSuccess, sendError } from "../utils/apiResponse.js";
import { areStrings, normalizeEmail } from "../utils/validations.js";
import { generateOtp, hashSecret } from "../utils/secrets.js";

export const forgotPassword = async (req, res) => {
    //console.log("Forgot Password Controller Hits.")
    try {
        //console.log("Entered Forgot Password Controller try Block.")
        const { email: rawEmail } = req.body;
        if (!rawEmail) {
            return sendError(res, 400, "Email is Required")
        }
        if (!areStrings(rawEmail)) {
            return sendError(res, 400, "Invalid input.");
        }
        const email = normalizeEmail(rawEmail);
        const user = await User.findOne({ email });

        if (!user) {
            return sendSuccess(res, 200, "If an account with this email exists, an OTP has been sent.")
        }

        // ── Resend OTP Cooldown ──
        if (user.otpSentAt) {

            const secondsPassed =
                Math.floor((Date.now() - user.otpSentAt.getTime()) / 1000);

            const cooldown = 60;

            if (secondsPassed < cooldown) {

                return sendError(res, 429, `Please wait ${cooldown - secondsPassed
                    } seconds before requesting another OTP.`);

            }

        }

        const otp = generateOtp();
        const otpExpiry = new Date(Date.now() + 5 * 60 * 1000);
        user.otp = hashSecret(otp);   // the database keeps only a fingerprint; the real code goes in the email
        user.otpExpiry = otpExpiry;
        user.otpSentAt = new Date();
        user.otpAttempts = 0;

        await user.save();
        await sendEmail(email, otp);
        return sendSuccess(res, 200, "If an account with this email exists, an OTP has been sent.")


    }
    catch (error) {
        console.error(error);
        return sendError(res, 500, "Internal Server Error", error.message);
    }
}