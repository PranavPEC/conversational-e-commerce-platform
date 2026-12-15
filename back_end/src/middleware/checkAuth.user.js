import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { sendError } from "../utils/apiResponse.js";
dotenv.config();

export const checkAuth = (req, res, next) => {
    try {
        const token = req.cookies.token;
        if (!token) {
            return sendError(res, 401, "User is not Authenticated.");
        }
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.userId = decoded.id;
        next();
    } catch (error) {
        // jwt.verify throws for a tampered or expired token
        return sendError(res, 401, "Invalid or Expired Token");
    }
};
