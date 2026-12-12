import User from "../models/user.model.js";
import { sendError } from "../utils/apiResponse.js";

export const checkAdmin = async (req, res, next) => {
    try {
        // req.userId was already attached by checkAuth middleware
        // We just need to look up that user and check their role
        const user = await User.findById(req.userId);

        if (!user) {
            return sendError(res, 404, "User Not Found.");
        }

        if (user.role !== "admin") {
            return sendError(res, 403, "Access Denied. Admins Only.");
        }

        // User is admin — let the request continue
        next();

    } catch (error) {
        console.error(error);
        // error.message (a string) like every controller does — the old code sent the whole Error object
        return sendError(res, 500, "Internal Server Error", error.message);
    }
};
