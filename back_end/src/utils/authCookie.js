import generateToken from "../config/token.js";

// The login cookie, defined ONCE. Everything that signs someone in (password login, social login,
// email verification) calls this, so a change to how the cookie is set (for example when deploying)
// is a one-place edit.
export const setAuthCookie = (res, userId) => {
    try {
        const token = generateToken(userId);
        res.cookie("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV == "production",
            sameSite: "lax",
            maxAge: 2 * 24 * 60 * 60 * 1000
        });
    }
    catch (error) {
        console.log("Error : ", error);
    }
};
