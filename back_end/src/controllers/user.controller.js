import express from "express";
import User from "../models/user.model.js";
import bcryptjs from "bcryptjs";
import uploadOnCloudinary, { UploadError } from "../config/cloudinary.js";
import adminAuth from "../config/firebaseAdmin.js";
import { sendSuccess, sendError } from "../utils/apiResponse.js";
import { areStrings, isValidEmail, isValidPassword, normalizeEmail } from "../utils/validations.js";
import { checkPassword } from "../utils/passwordCheck.js";
import { setAuthCookie } from "../utils/authCookie.js";
import { sendVerificationEmail } from "../utils/sendEmail.js";
import { clearVerificationCode, issueVerificationCode, newVerificationCode, secondsUntilResend, VERIFY_SELECT } from "../utils/emailVerification.js";


export const home = (req, res) => {
    return sendSuccess(res, 200, "Welcome to Conversational E-Commerce Platform");
}

export const createNewUser = async (req, res) => {
    try {
        let { name, email, password, role } = req.body;
        if (!name || !email || !password || !role) {
            return sendError(res, 400, "Please provide Complete Info");
        }
        if (!areStrings(name, email, password, role)) {
            return sendError(res, 400, "Invalid input.");
        }

        // ── Same rules the signup form applies, now enforced where they cannot be bypassed ──
        name = name.trim();
        email = normalizeEmail(email);
        if (!name || name.length > 100) {
            return sendError(res, 400, "Please provide a valid name.");
        }
        if (!isValidEmail(email)) {
            return sendError(res, 400, "Please provide a valid email address.");
        }
        const passwordError = isValidPassword(password);
        if (passwordError) {
            return sendError(res, 400, passwordError);
        }
        if (!["user", "seller", "admin"].includes(role)) {
            return sendError(res, 400, "Invalid role.");
        }

        let existUser = await User.findOne({ email });
        if (existUser) {
            if (existUser.emailVerified === false) {
                // Someone signed up with this address but never confirmed it. We cannot tell whether that was
                // the owner, so we do not hand the address over: the real owner proves it with Forgot Password.
                return sendError(res, 400, "This email was already used to sign up but has not been verified. Log in to get a new verification code, or use Forgot Password to set your own password.");
            }
            return sendError(res, 400, "User Already Exists. Login In");
        }
        let profileImage;
        if (req.file) {
            profileImage = await uploadOnCloudinary(req.file);
        }
        if(role === 'admin'){
            role='user'; // Prevent users from creating admin accounts
        }
        const sellerStatus = role === 'seller' ? 'pending' : 'not_applicable';
        const hashpassword = await bcryptjs.hash(password, 10);

        // The account exists but is NOT logged in and cannot log in: first the owner of the address must prove it
        // with the 6-digit code we email (together with the password they just chose).
        const { otp, fields } = newVerificationCode();
        const newUser = await User.create({
            name,
            email,
            password: hashpassword,
            profileImage,
            role,
            sellerStatus,
            emailVerified: false,
            ...fields
        });
        try {
            await sendVerificationEmail(email, otp);
        }
        catch (mailError) {
            // No email, no way to verify: do not leave an account stuck in limbo.
            console.error("Verification email failed:", mailError.message);
            await User.deleteOne({ _id: newUser._id });
            return sendError(res, 502, "We could not send the verification email. Please check the address and try again.");
        }
        return sendSuccess(res, 201, "Account created. We sent a 6-digit verification code to your email.", { email, verificationRequired: true });
    }
    catch (error) {
        if (error instanceof UploadError) {
            return sendError(res, 502, error.message);
        }
        // Two signups with the same email at the same instant: the database's unique index let only one in.
        if (error?.code === 11000) {
            return sendError(res, 400, "User Already Exists. Login In");
        }
        console.error(error);
        return sendError(res, 500, "Internal Server Error", error.message);
    }
}

export const socialAuth = async (req, res) => {
    try {
        const { idToken } = req.body;
        if (!idToken || !areStrings(idToken)) {
            return sendError(res, 400, "ID Token is required");
        }

        // Verify the ID token using Firebase Admin SDK
        const decoded = await adminAuth.verifyIdToken(idToken);
        const { email: tokenEmail, name, picture, firebase, email_verified } = decoded;
        const provider = firebase.sign_in_provider === "facebook.com" ? "facebook" : "google"; // e.g., "google" or "facebook"
        // Check if the user already exists in your database
        if(!tokenEmail){
            return sendError(res, 400, "Email not found in the token. Cannot proceed with authentication.");
        }
        // We sign people in BY EMAIL. That is only safe if the provider has confirmed the person really owns
        // that address; otherwise someone could register a provider account with a victim's email and walk
        // into the victim's ShopAI account.
        if (email_verified !== true) {
            return sendError(res, 403, "Your email address is not verified with the sign-in provider. Please verify it there and try again.");
        }
        const email = normalizeEmail(tokenEmail);
        let user = await User.findOne({ email });
        if (!user) {
            try {
                // Some providers send no display name, and the account needs one.
                user = await User.create({
                    name: name || email.split("@")[0],
                    email,
                    provider: provider,
                    profileImage: picture,
                    emailVerified: true   // the provider has confirmed the address (checked above)
                });
            } catch (createError) {
                // Two sign-ins at the same moment: the other one created the account first.
                if (createError?.code !== 11000) throw createError;
                user = await User.findOne({ email });
            }
        }

        // Somebody signed up here with this address and a password but never proved the address is theirs.
        // The provider has now proved it for the person signing in, so THEY are the owner, and the password
        // set by the unproven party must not survive.
        if (user.emailVerified === false) {
            user.emailVerified = true;
            user.provider = provider;
            user.password = undefined;
            clearVerificationCode(user);
            await user.save();
        }

        setAuthCookie(res, user._id);

        return sendSuccess(res, 200, "Signed in successfully");
    } catch (error) {
        console.error(error);
        return sendError(res, 500, "Authentication Failed", error.message);
    }
}

// PATCH /users/me — you can only ever edit your own account, so the id comes from the login,
// not from the URL.
export const updateUser = async (req, res) => {
    try {
        const { name, email, phone, dateOfBirth, gender } = req.body;

        // ── Fetch first so we can enforce the gender-lock rule before saving ──
        // findByIdAndUpdate would blindly overwrite; we need the current value.
        const user = await User.findById(req.userId).select("-password");
        if (!user) {
            return sendError(res, 404, "User Not Found.");
        }

        // ── Gender lock: set-once, never change ──
        // We return a 400 rather than silently dropping the value because silent
        // discarding is deceptive — the caller (including a direct API client
        // bypassing the UI) would think the save succeeded while the change was
        // quietly ignored. A 400 makes the contract explicit and honest.
        const currentGenderIsSet = user.gender && user.gender.trim() !== ''
        if (currentGenderIsSet && gender !== undefined && gender !== user.gender) {
            return sendError(res, 400, "Gender can only be set once and cannot be changed.");
        }

        // ── Email: same rules as signup, and it must not belong to somebody else ──
        let newEmail;
        if (email !== undefined) {
            if (!areStrings(email)) {
                return sendError(res, 400, "Invalid input.");
            }
            newEmail = normalizeEmail(email);
            if (!isValidEmail(newEmail)) {
                return sendError(res, 400, "Please provide a valid email address.");
            }
            if (newEmail !== user.email && await User.exists({ email: newEmail, _id: { $ne: user._id } })) {
                return sendError(res, 409, "This email is already in use.");
            }
        }

        // ── Apply all updatable fields ──
        if (name !== undefined) user.name = name;
        if (newEmail !== undefined) user.email = newEmail;
        if (phone !== undefined) user.phone = phone;
        if (dateOfBirth !== undefined) user.dateOfBirth = dateOfBirth;

        // Only write gender when it isn't already locked
        // (if locked and same value was sent, the guard above already passed, no need to reassign)
        if (!currentGenderIsSet && gender !== undefined) {
            user.gender = gender;
        }

        if (req.file) {
            user.profileImage = await uploadOnCloudinary(req.file);
        }

        await user.save();

        return sendSuccess(res, 200, "User Fetched Successfully.", { user });
    }
    catch (error) {
        if (error instanceof UploadError) {
            return sendError(res, 502, error.message);
        }
        // Someone else took the address between our check and the save.
        if (error?.code === 11000) {
            return sendError(res, 409, "This email is already in use.");
        }
        console.error(error);
        return sendError(res, 500, "Internal Server Error", error.message);
    }
}


export const login = async (req, res) => {
    try {
        let { email, password } = req.body;
        if (!email || !password) {
            return sendError(res, 400, "Please provide Complete Info");
        }
        if (!areStrings(email, password)) {
            return sendError(res, 400, "Invalid input.");
        }
        email = normalizeEmail(email);
        let existUser = await User.findOne({ email }).select(VERIFY_SELECT);
        if (!existUser) {
            return sendError(res, 404, "User Not Found.");
        }
        if (existUser.provider !== 'local') {
            const providerLabel= existUser.provider === 'google' ? 'Google Sign-In' : 'Facebook Sign-In';
            return sendError(res, 400, `This account uses ${providerLabel}. Please log in with ${providerLabel}.`);
        }

        // Lock check, password check and the attempt counter (shared with the verification endpoints).
        const passwordProblem = await checkPassword(existUser, password);
        if (passwordProblem) {
            return sendError(res, passwordProblem.status, passwordProblem.message);
        }

        // Right password, but the address was never confirmed: this is the person who signed up, so send a
        // fresh code (unless one was just sent) and tell the frontend to show the verification screen.
        if (existUser.emailVerified === false) {
            if (secondsUntilResend(existUser) === 0) {
                try { await issueVerificationCode(existUser); }
                catch (mailError) { console.error("Verification email failed:", mailError.message); }
            }
            return sendError(res, 403, "Please verify your email address first. We sent a verification code to your email.", null, { emailNotVerified: true, email: existUser.email });
        }

        setAuthCookie(res, existUser._id);
        return sendSuccess(res, 200, "User Logged In Successfully.", {
            user: {
                _id: existUser._id,
                name: existUser.name,
                email: existUser.email,
                role: existUser.role,
                sellerStatus: existUser.sellerStatus,
            }
        });
    }
    catch (error) {
        console.error(error);
        return sendError(res, 500, "Internal Server Error", error.message);
    }
}

export const logout = async (req, res) => {
    try {
        res.clearCookie("token");
        return sendSuccess(res, 200, "User Successfully Logged Out.")
    }
    catch (error) {
        console.error(error);
        return sendError(res, 500, "Internal Server Error", error.message);
    }
}

export const getCurrentUser = async (req, res) => {
    try {
        let userId = req.userId;
        if (!userId) {
            return sendError(res, 401, "User not found.")
        }
        let user = await User.findById(userId).select("-password");
        if (!user) {
            return sendError(res, 404, "User not found.")
        }
        return sendSuccess(res, 200, "User Fetched Successfully.", { user });
    }
    catch (error) {
        console.error(error);
        return sendError(res, 500, error?.message || "Internal Server Error", error?.message || "Internal Server Error")
    }
}
