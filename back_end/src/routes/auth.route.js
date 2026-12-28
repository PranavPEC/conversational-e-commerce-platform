import express from "express";
import { createNewUser, login, logout, socialAuth } from "../controllers/user.controller.js";
import { upload } from "../middleware/multer.js";
import { checkAuth } from "../middleware/checkAuth.user.js";
import { forgotPassword } from "../controllers/forgotpassword.controller.js";
import { verifyOTP } from "../controllers/verifyotp.controller.js";
import { resetPassword } from "../controllers/resetpassword.controller.js";
import { rejectOperatorKeys } from "../middleware/rejectOperatorKeys.js";
import { verifyEmail, resendVerification } from "../controllers/verifyemail.controller.js";
import { loginLimiter, signupLimiter, forgotPasswordLimiter, socialAuthLimiter, emailVerificationLimiter } from "../middleware/rateLimiter.js";

// Mounted at /api/v1/auth  (see routes/index.js). Everything about proving who you are.
const authRouter = express.Router();

authRouter.post("/signup", signupLimiter, upload.single("profileImage"), rejectOperatorKeys, createNewUser);
authRouter.post("/login", loginLimiter, login);
authRouter.post("/logout", checkAuth, logout);
authRouter.post("/verify-email", emailVerificationLimiter, verifyEmail);
authRouter.post("/resend-verification", emailVerificationLimiter, resendVerification);
authRouter.post("/forgot-password", forgotPasswordLimiter, forgotPassword);
authRouter.post("/verify-otp", verifyOTP);
authRouter.post("/reset-password", resetPassword);
authRouter.post("/social", socialAuthLimiter, socialAuth);

export default authRouter;
