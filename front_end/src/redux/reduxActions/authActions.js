// src/redux/reduxActions/authActions.js

import axios from "axios";
import { GET_USER_DATA_URL, LOGIN_URL, LOGOUT_URL, SIGNUP_URL, FORGOT_PASSWORD_URL, VERIFY_OTP_URL, RESET_PASSWORD_URL, UPDATE_USER_URL, SOCIAL_AUTH_URL, VERIFY_EMAIL_URL, RESEND_VERIFICATION_URL } from "../../config/urls";
import { buildFormData } from "../../utils/CommonFunctions.js";
// add SOCIAL_AUTH_URL to your existing import from "../../config/urls"
import store from "../reduxStore";

import {
  setUserData,
  clearUserData,
  setAuthLoading,
} from "../reduxReducers/authReducers";

const { dispatch } = store;

export const preloadSocialAuth = () => import("../../config/Firebase.js").catch(() => {})

export const fetchUserData = async () => {
  dispatch(setAuthLoading(true));

  try {
    const { data } = await axios.get(
      GET_USER_DATA_URL,
      {
        withCredentials: true,
      }
    );

    dispatch(setUserData(data.data.user));

    return data.data.user;
  } catch (error) {
    dispatch(clearUserData());
    throw error;
  } finally {
    dispatch(setAuthLoading(false));
  }
};

export const logoutUser = async () => {
  dispatch(setAuthLoading(true));

  try {
    await axios.post(
      LOGOUT_URL,
      {},
      {
        withCredentials: true,
      }
    );

    dispatch(clearUserData());

    return true;
  }
  finally {
    dispatch(setAuthLoading(false));
  }
};

export const loginUser = async ({ email, password }) => {
  await axios.post(
    LOGIN_URL,
    { email, password },
    {
      withCredentials: true,
    }
  );
  await fetchUserData()
  return true;
};

export const signupUser = async (formData) => {
  // The server creates the account but does NOT log the person in: it emails a 6-digit code first
  // (see VerifyEmail.jsx). So there is no user to fetch yet.
  const { data } = await axios.post(
    SIGNUP_URL,
    formData,
    {
      withCredentials: true,
      headers: { 'Content-Type': 'multipart/form-data' }
    }
  );
  return data;
};

// ── Email verification ──
// Confirms the emailed code (together with the password chosen at signup). On success the server logs the
// person in, so we load the user and hand back the role (sellers continue to the KYC page).
export const verifyEmail = async ({ email, password, otp }) => {
  const { data } = await axios.post(
    VERIFY_EMAIL_URL,
    { email, password, otp },
    { withCredentials: true }
  );
  await fetchUserData()
  return { message: data.message, user: data.data.user };
};

// Asks for a new code (the server allows one per minute).
export const resendVerification = async ({ email, password }) => {
  const { data } = await axios.post(
    RESEND_VERIFICATION_URL,
    { email, password },
    { withCredentials: true }
  );
  return data;
};
// ── Forgot Password ──
export const forgotPassword = async ({ email }) => {
  const { data } = await axios.post(
    FORGOT_PASSWORD_URL,
    { email },
    {
      withCredentials: true,
    }
  );
  return data;
};

// ── Verify OTP ──
export const verifyOTP = async ({ email, otp }) => {
  const { data } = await axios.post(
    VERIFY_OTP_URL,
    { email, otp },
    {
      withCredentials: true,
    }
  );

  return {
    message: data.message,
    resetToken: data.data?.resetToken,
  };
};

// ── Update Profile ──
export const updateUserProfile = async ({ name, email, phone, dateOfBirth, gender, profileImageFile }) => {

  // Always builds multipart/form-data now (via buildFormData) instead of
  // JSON — this one request can carry text fields alone, an avatar alone,
  // or both together. Your controller already handles this: it only
  // touches profileImage when req.file is actually present, and Mongoose
  // ignores undefined fields, so partial updates stay safe either way.
  const formData = buildFormData(
    { name, email, phone, dateOfBirth, gender },
    profileImageFile,
    'profileImage'
  );

  const { data } = await axios.patch(
    UPDATE_USER_URL,
    formData,
    {
      withCredentials: true,
      headers: { 'Content-Type': 'multipart/form-data' }
    }
  );

  // Backend returns the full updated user (minus password) —
  // push it straight into Redux so Navbar, Profile, everywhere stays in sync.
  dispatch(setUserData(data.data.user));

  return data.data.user;

};

// ── Reset Password ──
export const resetPassword = async ({
  resetToken,
  newPassword,
}) => {
  const { data } = await axios.post(
    RESET_PASSWORD_URL,
    {
      resetToken,
      newPassword,
    },
    {
      withCredentials: true,
    }
  );

  return data;

};

export const googleLogin = async () => {
  const { signInWithGoogle } = await import("../../config/Firebase.js");
  const idToken = await signInWithGoogle();

  await axios.post(
    SOCIAL_AUTH_URL,
    { idToken },
    { withCredentials: true }
  );

  await fetchUserData();
  return true;
};

export const facebookLogin = async () => {
  const { signInWithFacebook } = await import("../../config/Firebase.js");
  const idToken = await signInWithFacebook();

  await axios.post(
    SOCIAL_AUTH_URL,
    { idToken },
    { withCredentials: true }
  );

  await fetchUserData();
  return true;
};