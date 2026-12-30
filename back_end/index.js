import "./src/config/validateEnv.js";   // FIRST: stops the server with a clear message if a setting is wrong
import express from "express";
import http from "http";
import mongoose from "mongoose";
import apiRouter, { API_BASE } from "./src/routes/index.js";
import { home } from "./src/controllers/user.controller.js";
import cookieParser from "cookie-parser";
import mongoConnect from "./src/config/db.js";
import { sendSuccess, sendError } from "./src/utils/apiResponse.js";
import { globalLimiter } from "./src/middleware/rateLimiter.js";
import { rejectOperatorKeys } from "./src/middleware/rejectOperatorKeys.js";
import { notFound, errorHandler } from "./src/middleware/errorHandlers.js";
import { initSocket, getIO } from "./src/socket/socketServer.js";
import { releaseExpiredReservations } from "./src/utils/inventory.js";
import { retryFailedRefunds } from "./src/utils/refund.js";
import helmet from "helmet";
import { razorpayWebhook } from "./src/controllers/webhook.controller.js";
import cors from "cors";

const app = express();

app.use(helmet());
app.use(cookieParser());
app.use(cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
    // Browsers hide most response headers from cross-origin pages. The invoice download
    // needs Content-Disposition so the saved file gets the invoice number as its name.
    exposedHeaders: ["Content-Disposition"]
}));
// Razorpay's webhook must come BEFORE express.json(): its signature is computed over the raw
// bytes. It is also outside the rate limiter, so Razorpay's retries are never refused.
app.post(`${API_BASE}/payments/webhook`, express.raw({ type: "application/json" }), razorpayWebhook);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(globalLimiter);
// Refuse "$operator" keys in JSON / form bodies and query strings (multipart routes add it after multer).
app.use(rejectOperatorKeys);
app.set("trust proxy", 1); // trust first proxy
const port = process.env.PORT || 5000;

// Health check for hosting platforms. Deliberately NOT under /api/v1.
// It tells the truth: a server that has lost its database is not healthy, and a host can
// use a failing check to restart it.
app.get("/health", (req, res) => {
    if (mongoose.connection.readyState !== 1) {   // 1 = connected
        return sendError(res, 503, "Database is not connected.");
    }
    return sendSuccess(res, 200, "OK");
});
// Some hosts ping "/" instead of /health, so the root keeps answering with the welcome message.
app.get("/", home);

// The whole REST API lives under /api/v1 (see src/routes/index.js and API.md).
app.use(API_BASE, apiRouter);

// Must come last: unknown URLs get a JSON 404, and any error becomes a clean JSON response.
app.use(notFound);
app.use(errorHandler);

const server = http.createServer(app);
initSocket(server);

let sweeper = null;

const start = async () => {
    // Connect to the database BEFORE accepting traffic. If it fails, stop: a host will then show
    // a failed deploy / restart us, instead of leaving a server that answers every request with 500.
    try {
        await mongoConnect();
    } catch (error) {
        console.error("Could not connect to MongoDB:", error.message);
        console.error("Check MONGODB_URL, and that the database allows connections from this machine.");
        process.exit(1);
    }

    server.listen(port, () => {
        console.log(`Server is listening on port ${port}`);

        // Every minute, give back stock held by checkouts that were never paid.
        // Safe if it overlaps with a payment: each order is flipped atomically.
        sweeper = setInterval(() => {
            retryFailedRefunds().catch((error) => console.error("Refund retry failed:", error.message));
            releaseExpiredReservations().catch((error) =>
                console.error("Reservation sweep failed:", error.message)
            );
        }, 60 * 1000);
        sweeper.unref();
    });
};

// ── Graceful shutdown ──
// Hosts stop a server with SIGTERM on every deploy or restart (Ctrl+C sends SIGINT). Killing the
// process on the spot could cut a customer's payment in half, so instead: stop taking new
// requests, let the ones in progress finish, close the database, then exit.
let shuttingDown = false;
const shutdown = (reason, exitCode = 0) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`${reason}: shutting down gracefully...`);

    // If something refuses to finish, do not hang forever.
    setTimeout(() => {
        console.error("Shutdown took too long, forcing exit.");
        process.exit(1);
    }, 10 * 1000).unref();

    if (sweeper) clearInterval(sweeper);

    // A browser keeps its connection open for the next request ("keep-alive"), and the server cannot
    // finish closing while one is open. So, until we are closed, drop each connection as soon as it
    // is idle: a request still in progress is left alone and finishes normally.
    const idleSweep = setInterval(() => server.closeIdleConnections?.(), 200);
    idleSweep.unref();

    const finish = async () => {
        clearInterval(idleSweep);
        try { await mongoose.connection.close(); } catch { /* already closed */ }
        process.exit(exitCode);
    };
    // Closing Socket.io also closes the HTTP server underneath it.
    const io = getIO();
    if (io) io.close(finish); else server.close(finish);
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
// A bug that nothing caught: log it, then restart cleanly instead of limping on in an unknown state.
process.on("unhandledRejection", (reason) => {
    console.error("Unhandled promise rejection:", reason);
    shutdown("unhandledRejection", 1);
});
process.on("uncaughtException", (error) => {
    console.error("Uncaught exception:", error);
    shutdown("uncaughtException", 1);
});

start();
