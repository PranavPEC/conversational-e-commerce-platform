import "dotenv/config";

// ── Checks the server's settings BEFORE anything else starts ──
// Without this, a missing setting shows up later as a confusing crash ("Cannot read
// properties of undefined") or, worse, as a server that starts but quietly cannot log
// anyone in. index.js imports this file FIRST, so a mistake stops the server right away
// with a message that says exactly what to fix.
// Only the NAMES of settings are ever printed, never their values.

export const REQUIRED = [
    ["MONGODB_URL", "connection string of the MongoDB database"],
    ["JWT_SECRET", "secret used to sign login cookies"],
    ["CLIENT_URL", "address of the frontend, e.g. http://localhost:5173 (CORS and sockets)"],
    ["FIREBASE_PROJECT_ID", "Firebase project (Google / Facebook sign-in)"],
    ["FIREBASE_CLIENT_EMAIL", "Firebase service account email"],
    ["FIREBASE_PRIVATE_KEY", "Firebase service account private key"],
    ["CLOUDINARY_CLOUD_NAME", "Cloudinary account (image storage)"],
    ["CLOUDINARY_API_KEY", "Cloudinary API key"],
    ["CLOUDINARY_API_SECRET", "Cloudinary API secret"],
    ["RAZORPAY_KEY_ID", "Razorpay key id (payments)"],
    ["RAZORPAY_KEY_SECRET", "Razorpay key secret"],
    ["EMAIL_USER", "email account that sends password-reset OTPs"],
    ["EMAIL_PASS", "password / app password of that email account"],
];

// Pure function (no printing, no exiting) so it can be tested with any set of settings.
export const checkEnv = (env) => {
    const problems = [];
    const warnings = [];
    const isProduction = env.NODE_ENV === "production";
    const has = (name) => typeof env[name] === "string" && env[name].trim() !== "";

    for (const [name, purpose] of REQUIRED) {
        if (!has(name)) problems.push(`${name} is missing (${purpose}).`);
    }

    if (has("PORT") && !(/^\d+$/.test(env.PORT) && Number(env.PORT) >= 1 && Number(env.PORT) <= 65535)) {
        problems.push("PORT must be a number between 1 and 65535.");
    }

    if (has("CLIENT_URL")) {
        let url = null;
        try { url = new URL(env.CLIENT_URL); } catch { /* handled below */ }
        if (!url || !["http:", "https:"].includes(url.protocol)) {
            problems.push("CLIENT_URL must be a full address such as https://shop.example.com (it has no http:// or https://).");
        } else if (env.CLIENT_URL.endsWith("/") || url.pathname !== "/") {
            // The browser sends Origin: https://shop.example.com (no trailing slash). CORS compares the
            // two as exact text, so a trailing slash or a path makes EVERY browser request fail.
            problems.push("CLIENT_URL must be just the origin, with no trailing slash and no path (e.g. https://shop.example.com).");
        } else if (url.protocol === "https:" && !isProduction) {
            warnings.push("CLIENT_URL is https:// but NODE_ENV is not 'production', so the login cookie will not be marked Secure.");
        } else if (url.protocol === "http:" && isProduction && !["localhost", "127.0.0.1"].includes(url.hostname)) {
            warnings.push("NODE_ENV is 'production' but CLIENT_URL is plain http://. Secure cookies are not sent over http, so login will not work.");
        }
    }

    if (has("FIREBASE_PRIVATE_KEY") && !env.FIREBASE_PRIVATE_KEY.includes("PRIVATE KEY")) {
        problems.push("FIREBASE_PRIVATE_KEY does not look like a private key (it should contain -----BEGIN PRIVATE KEY-----).");
    }

    // Optional while developing (Razorpay cannot reach localhost), required when live
    if (!has("RAZORPAY_WEBHOOK_SECRET")) {
        const message = "RAZORPAY_WEBHOOK_SECRET is missing (payment confirmation from Razorpay's servers).";
        if (isProduction) problems.push(message); else warnings.push(message);
    }

    if (isProduction) {
        if (has("JWT_SECRET") && env.JWT_SECRET.length < 32) {
            problems.push("JWT_SECRET is too short for production. Use at least 32 random characters.");
        }
        if (has("RAZORPAY_KEY_ID") && env.RAZORPAY_KEY_ID.startsWith("rzp_test_")) {
            warnings.push("RAZORPAY_KEY_ID is a TEST key. Real customers cannot pay with it.");
        }
    }

    return { problems, warnings };
};

const { problems, warnings } = checkEnv(process.env);
warnings.forEach((warning) => console.warn(`⚠️  ${warning}`));
if (problems.length > 0) {
    console.error("\n❌ The server cannot start. Fix these settings in your .env file (or the hosting platform's environment settings):\n");
    problems.forEach((problem) => console.error(`   • ${problem}`));
    console.error("\nSee .env.example for the full list.\n");
    process.exit(1);
}
