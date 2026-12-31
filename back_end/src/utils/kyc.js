import { v2 as cloudinary } from "cloudinary";

const LINK_MINUTES = 10;

// Only the last 4 digits of an Aadhaar number are ever stored
export const maskAadhaar = (value) => `XXXXXXXX${String(value).slice(-4)}`;

// Turn a Cloudinary URL into a private reference "cld:<format>:<publicId>", which is not a link
export const toPrivateRef = (url) => {
    const match = String(url).match(
        /res\.cloudinary\.com\/[^/]+\/image\/(?:upload|authenticated)\/(?:s--[^/]+--\/)?(?:v\d+\/)?(.+)\.(\w+)$/
    );
    return match ? `cld:${match[2]}:${match[1]}` : null;
};

// A short-lived download link for an admin. Anything that is not a private reference is returned as is.
export const toViewUrl = (value) => {
    if (!String(value || "").startsWith("cld:")) return value;
    const [, format, ...publicId] = value.split(":");
    return cloudinary.utils.private_download_url(publicId.join(":"), format, {
        type: "authenticated",
        expires_at: Math.floor(Date.now() / 1000) + LINK_MINUTES * 60,
    });
};
