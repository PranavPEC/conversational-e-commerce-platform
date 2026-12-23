import multer from "multer";
import { sendError } from "../utils/apiResponse.js";

// ── Upload rules (one place to change them) ──
const MAX_FILE_SIZE = 5 * 1024 * 1024;   // 5 MB per image
const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

// Memory storage: the file is held in RAM for the length of the request and goes straight to
// Cloudinary (see config/cloudinary.js). It is never written to the server's disk, which means
// no leftover files, no folder that has to exist, and it works on hosts whose disk is read-only
// or wiped on every restart.
const rawUpload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: MAX_FILE_SIZE,
        files: 2,                  // the most any route takes (seller KYC: Aadhar + PAN)
        fields: 30,
        fieldSize: 200 * 1024,     // a text field (e.g. a product description) up to 200 KB
        parts: 40,
    },
    fileFilter: (req, file, cb) => {
        if (ALLOWED_TYPES.includes(file.mimetype)) return cb(null, true);
        const error = new Error("Only JPEG, PNG and WebP images are allowed.");
        error.code = "INVALID_FILE_TYPE";
        cb(error);
    },
});

// The MIME type comes from the client, so anyone can label a text file "image/png".
// The first bytes of a real image identify its format ("magic numbers"), so check those too.
const looksLikeImage = (buffer) => {
    if (!buffer || buffer.length < 12) return false;
    const jpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    const png = buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    const webp = buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP";
    return jpeg || png || webp;
};

const uploadedFiles = (req) => [
    ...(req.file ? [req.file] : []),
    ...Object.values(req.files || {}).flat(),
];

// multer's own errors become a clear 400 JSON message (not an HTML error page / a 500).
const messageFor = (error) => {
    if (error.code === "LIMIT_FILE_SIZE") return `Image is too large. The maximum size is ${MAX_FILE_SIZE / 1024 / 1024} MB.`;
    if (error.code === "LIMIT_UNEXPECTED_FILE") return "Unexpected file or file field in the upload.";
    if (error.code === "INVALID_FILE_TYPE") return error.message;
    if (["LIMIT_FILE_COUNT", "LIMIT_PART_COUNT", "LIMIT_FIELD_COUNT", "LIMIT_FIELD_KEY", "LIMIT_FIELD_VALUE"].includes(error.code)) return "The upload has too many parts or a field that is too large.";
    return "The upload could not be read. Please try again.";
};

const guard = (multerMiddleware) => (req, res, next) => {
    multerMiddleware(req, res, (error) => {
        if (error) return sendError(res, 400, messageFor(error));
        if (!uploadedFiles(req).every((file) => looksLikeImage(file.buffer))) {
            return sendError(res, 400, "The uploaded file is not a valid JPEG, PNG or WebP image.");
        }
        next();
    });
};

// Same call style as before: upload.single("image") and upload.fields([...]).
export const upload = {
    single: (fieldName) => guard(rawUpload.single(fieldName)),
    fields: (fieldList) => guard(rawUpload.fields(fieldList)),
};
