import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";
dotenv.config();

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

// Thrown when Cloudinary could not store an image. Controllers turn it into a 502 and STOP,
// so a failed upload can never be saved as "no image" (or erase the image that was there).
export class UploadError extends Error {
    constructor(message = "Image upload failed. Please try again.") {
        super(message);
        this.name = "UploadError";
    }
}

// Sends one uploaded file to Cloudinary and returns its https URL.
//   file    : the object multer gives us (memory storage, so it carries file.buffer)
//   options : extra Cloudinary options, e.g. { type: "authenticated" } for private files
// Nothing touches the server's disk: the bytes go straight from memory to Cloudinary.
// Returns null when there is no file; throws UploadError when the upload fails.
const uploadOnCloudinary = (file, options = {}) =>
    new Promise((resolve, reject) => {
        if (!file?.buffer) return resolve(null);

        const stream = cloudinary.uploader.upload_stream(
            { resource_type: "image", ...options },
            (error, result) => {
                if (error || !result?.secure_url) {
                    console.error("Cloudinary upload failed:", error?.message || error);
                    return reject(new UploadError());
                }
                resolve(result.secure_url);
            }
        );
        stream.end(file.buffer);
    });

export default uploadOnCloudinary;
