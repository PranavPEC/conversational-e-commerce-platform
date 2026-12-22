import express from "express";
import http from "http";
import dotenv from "dotenv";
import apiRouter, { API_BASE } from "./src/routes/index.js";
import { home } from "./src/controllers/user.controller.js";
import cookieParser from "cookie-parser";
import mongoConnect from "./src/config/db.js";
import { sendSuccess } from "./src/utils/apiResponse.js";
import { globalLimiter } from "./src/middleware/rateLimiter.js";
import { rejectOperatorKeys } from "./src/middleware/rejectOperatorKeys.js";
import { initSocket } from "./src/socket/socketServer.js";
import { releaseExpiredReservations } from "./src/utils/inventory.js";
import helmet from "helmet";
import cors from "cors";

dotenv.config();
// console.log("KEY_ID:", process.env.RAZORPAY_KEY_ID)
// console.log("KEY_SECRET:", process.env.RAZORPAY_KEY_SECRET)
const app=express();

app.use(helmet());
app.use(cookieParser());
app.use(cors({
    origin:process.env.CLIENT_URL,
    credentials:true,
    // Browsers hide most response headers from cross-origin pages. The invoice download
    // needs Content-Disposition so the saved file gets the invoice number as its name.
    exposedHeaders:["Content-Disposition"]
}
));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(globalLimiter);
// Refuse "$operator" keys in JSON / form bodies and query strings (multipart routes add it after multer).
app.use(rejectOperatorKeys);
app.set("trust proxy", 1); // trust first proxy
const port=process.env.PORT || 5000;

// Health check for hosting platforms. Deliberately NOT under /api/v1.
app.get("/health", (req, res) => sendSuccess(res, 200, "OK"));
// Some hosts ping "/" instead of /health, so the root keeps answering with the welcome message.
app.get("/", home);

// The whole REST API lives under /api/v1 (see src/routes/index.js and API.md).
app.use(API_BASE, apiRouter);

const server = http.createServer(app);
initSocket(server);

server.listen(port,()=>{
    mongoConnect();
    console.log(`Server is listening on port ${port}`);

    // Every minute, give back stock held by checkouts that were never paid.
    // Safe if it overlaps with a payment: each order is flipped atomically.
    setInterval(() => {
        releaseExpiredReservations().catch((error) =>
            console.error("Reservation sweep failed:", error.message)
        );
    }, 60 * 1000).unref();
});