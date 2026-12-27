import crypto from "crypto";

// ── Password-reset secrets ──
// Three rules: (1) generate them with a cryptographically secure generator, (2) never keep the
// real value in the database, (3) compare in constant time.

// A 6-digit one-time code. crypto.randomInt is unpredictable; Math.random() is not meant for secrets.
export const generateOtp = () => crypto.randomInt(100000, 1000000).toString();

// The temporary token handed out after the OTP is verified (256 random bits).
export const generateResetToken = () => crypto.randomBytes(32).toString("hex");

// A "fingerprint" of a secret: the same input always gives the same output, but the input cannot be
// worked out from it. We store the fingerprint, so someone who reads the database cannot use a stored
// OTP or reset token. It is keyed with JWT_SECRET (an HMAC): a bare hash of a 6-digit code could be
// reversed in a fraction of a second by trying all 1,000,000 codes, and the key stops that.
export const hashSecret = (value) =>
    crypto.createHmac("sha256", process.env.JWT_SECRET).update(String(value)).digest("hex");

// Equality that takes the same time whether the first character or the last one differs,
// so response timing leaks nothing about how close a guess was.
export const safeEqual = (a, b) => {
    const left = Buffer.from(String(a));
    const right = Buffer.from(String(b));
    return left.length === right.length && crypto.timingSafeEqual(left, right);
};
