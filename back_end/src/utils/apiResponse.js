// back_end/utils/apiResponse.js
export const sendSuccess = (res, statusCode, message, data = null) => {
    return res.status(statusCode).json({ success: true, statusCode, message, data, error: null })
}

// `error` is internal detail (a database message, a stack hint). It helps while developing, so it
// is included then, but it is NEVER sent to customers when NODE_ENV is "production".
// `data` is for the rare error the frontend must recognise by code rather than by wording
// (for example { emailNotVerified: true } on a blocked login).
export const sendError = (res, statusCode, message, error = null, data = null) => {
    const detail = process.env.NODE_ENV === "production" ? null : error
    return res.status(statusCode).json({ success: false, statusCode, message, data, error: detail })
}
