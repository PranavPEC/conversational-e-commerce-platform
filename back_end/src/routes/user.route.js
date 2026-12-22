import express from "express";
import { getCurrentUser, updateUser } from "../controllers/user.controller.js";
import { upload } from "../middleware/multer.js";
import { checkAuth } from "../middleware/checkAuth.user.js";
import { rejectOperatorKeys } from "../middleware/rejectOperatorKeys.js";

// Mounted at /api/v1/users. "me" is whoever is logged in, so no id is needed in the URL.
const userRouter = express.Router();

userRouter.get("/me", checkAuth, getCurrentUser);
userRouter.patch("/me", checkAuth, upload.single("profileImage"), rejectOperatorKeys, updateUser);

export default userRouter;
