// One-time cleanup of KYC data saved before documents were private.
//   node scripts/protect-kyc.js          shows what would change
//   node scripts/protect-kyc.js --apply  changes it
import "dotenv/config";
import mongoose from "mongoose";
import { v2 as cloudinary } from "cloudinary";
import "../src/config/cloudinary.js";
import User from "../src/models/user.model.js";
import { maskAadhaar, toPrivateRef } from "../src/utils/kyc.js";

const apply = process.argv.includes("--apply");
await mongoose.connect(process.env.MONGODB_URL);

const sellers = await User.find({ "sellerDocuments.submittedAt": { $ne: null } });
for (const seller of sellers) {
    const documents = seller.sellerDocuments;
    const changes = {};
    try {
        if (/^\d{12}$/.test(documents.aadharNumber || "")) {
            changes["sellerDocuments.aadharNumber"] = maskAadhaar(documents.aadharNumber);
        }
        for (const field of ["aadharImage", "panImage"]) {
            const url = documents[field] || "";
            const ref = url.includes("/image/upload/") ? toPrivateRef(url) : null;
            if (!ref) continue;
            if (apply) {
                const publicId = ref.split(":").slice(2).join(":");
                await cloudinary.uploader.rename(publicId, publicId, {
                    type: "upload", to_type: "authenticated", invalidate: true,
                });
            }
            changes[`sellerDocuments.${field}`] = ref;
        }
        const fields = Object.keys(changes);
        if (!fields.length) continue;
        if (apply) await User.updateOne({ _id: seller._id }, { $set: changes });
        console.log(`${apply ? "Protected" : "Would protect"} ${seller._id}: ${fields.length} field(s)`);
    } catch (error) {
        console.error(`FAILED for ${seller._id}:`, error.message || error.error?.message);
    }
}
console.log(apply ? "Done." : "Dry run only. Add --apply to make the changes.");
await mongoose.disconnect();
