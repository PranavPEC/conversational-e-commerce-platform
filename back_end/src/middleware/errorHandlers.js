import { sendError } from "../utils/apiResponse.js";

// Last two stops of every request. Without them Express answers unknown URLs and broken
// requests with its own HTML error page, which is not the JSON the frontend expects and (outside
// production) shows internal details.

// Nothing above matched the URL.
export const notFound = (req, res) => sendError(res, 404, "Route not found.");

// Anything that threw or called next(error): malformed JSON, a body that is too big, a bug.
// It needs all four parameters: that is how Express knows it is an error handler.
export const errorHandler = (error, req, res, next) => {
    // Part of the response is already sent, so we cannot send another: let Express end it.
    if (res.headersSent) return next(error);

    if (error.type === "entity.parse.failed") return sendError(res, 400, "Request body is not valid JSON.");
    if (error.type === "entity.too.large") return sendError(res, 413, "Request body is too large.");

    // Other client mistakes found by Express libraries (http-errors marks them "expose": safe to show).
    const status = error.status || error.statusCode;
    if (status >= 400 && status < 500 && error.expose) return sendError(res, status, error.message);

    console.error(error);
    return sendError(res, 500, "Internal Server Error", error.message);
};
