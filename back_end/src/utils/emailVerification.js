import { generateOtp, hashSecret } from "./secrets.js";
import { sendVerificationEmail } from "./sendEmail.js";

export const VERIFY_CODE_MINUTES = 10;
export const RESEND_COOLDOWN_SECONDS = 60;
export const MAX_VERIFY_ATTEMPTS = 5;

// The verification fields are hidden from normal queries (select: false) so they never leak into an
// API response. Code that needs them asks for them with this.
export const VERIFY_SELECT = "+emailVerifyOtp +emailVerifyExpiry +emailVerifyAttempts +emailVerifySentAt";

// A fresh 6-digit code: `otp` is what we email, `fields` is what we store (only a fingerprint of it).
export const newVerificationCode = () => {
    const otp = generateOtp();
    return {
        otp,
        fields: {
            emailVerifyOtp: hashSecret(otp),
            emailVerifyExpiry: new Date(Date.now() + VERIFY_CODE_MINUTES * 60 * 1000),
            emailVerifyAttempts: 0,
            emailVerifySentAt: new Date(),
        },
    };
};

export const clearVerificationCode = (user) => {
    user.emailVerifyOtp = undefined;
    user.emailVerifyExpiry = undefined;
    user.emailVerifyAttempts = 0;
    user.emailVerifySentAt = undefined;
};

// How long until another code may be sent (0 = now).
export const secondsUntilResend = (user) => {
    if (!user.emailVerifySentAt) return 0;
    const elapsed = (Date.now() - new Date(user.emailVerifySentAt).getTime()) / 1000;
    return Math.max(0, Math.ceil(RESEND_COOLDOWN_SECONDS - elapsed));
};

// Gives the user a new code and emails it. Saves the user. Throws if the email cannot be sent.
export const issueVerificationCode = async (user) => {
    const { otp, fields } = newVerificationCode();
    Object.assign(user, fields);
    await user.save();
    await sendVerificationEmail(user.email, otp);
};
