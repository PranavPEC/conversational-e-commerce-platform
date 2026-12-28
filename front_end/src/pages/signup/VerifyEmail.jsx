import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Mail } from "lucide-react";
import { useTranslation } from "react-i18next";
import useToast from "../../utils/useToast.js";
import { verifyEmail, resendVerification } from "../../redux/reduxActions/authActions.js";
import { getPendingPassword, clearPendingPassword } from "../../utils/pendingVerification.js";
import Toast from "../../components/common_components/Toast.jsx";
import BrandLogo from "../../components/common_components/BrandLogo.jsx";
// The six-box code input and the resend button are the same as on the forgot-password page.
import VerifyOTPForm from "../forgot_password/VerifyOTPForm.jsx";
import navigationStrings from "../../constants/navigationStrings/navigationStrings.js";

const EMPTY_CODE = ["", "", "", "", "", ""];

// Shown after signup (and after a login that was blocked because the address is not confirmed yet).
// The server emailed a 6-digit code; entering it, together with the password, confirms the address and
// logs the person in.
function VerifyEmail() {
    const navigate = useNavigate();
    const location = useLocation();
    const { t } = useTranslation("auth");
    const { toast, toastVisible, showToast, dismissToast } = useToast();

    // Passed by SignUp.jsx / Login.jsx. (The password is NOT in here: it is kept only in memory.)
    const email = location.state?.email;
    const notice = location.state?.notice;

    const [otp, setOtp] = useState(EMPTY_CODE);
    const [password, setPassword] = useState(getPendingPassword());
    // After a page refresh the password is gone from memory, so this page asks for it again.
    const [needsPassword] = useState(() => !getPendingPassword());
    const [loading, setLoading] = useState(false);
    const [resendTimer, setResendTimer] = useState(60);

    // Opened directly, with no email to verify: go to login (which will bring the person back here if needed).
    useEffect(() => {
        if (!email) navigate(navigationStrings.LOGIN, { replace: true });
    }, [email, navigate]);

    // One-off message from the login screen ("we sent you a code").
    useEffect(() => {
        if (notice) showToast(notice, "success");
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (resendTimer <= 0) return;
        const timer = setInterval(() => setResendTimer((previous) => previous - 1), 1000);
        return () => clearInterval(timer);
    }, [resendTimer]);

    const showError = (error) => {
        showToast(error.response ? error.response.data.message : t("server_not_reachable"));
    };

    const submit = async (code) => {
        if (loading) return;
        if (!password) return showToast(t("password_required"));
        if (code.length !== 6) return showToast(t("otp_incomplete"));

        setLoading(true);
        try {
            const result = await verifyEmail({ email, password, otp: code });
            clearPendingPassword();
            showToast(result.message, "success");
            // Sellers continue to upload their documents; everyone else goes to the shop.
            setTimeout(() => {
                navigate(
                    result.user?.role === "seller" ? navigationStrings.SELLER_KYC_DOCUMENTS : navigationStrings.HOME,
                    { replace: true }
                );
            }, 800);
        } catch (error) {
            showError(error);
        } finally {
            setLoading(false);
        }
    };

    const handleVerify = (event) => {
        event?.preventDefault();
        submit(otp.join(""));
    };

    // Typing the 6th digit submits by itself, as soon as the password is known.
    const handleOtpChange = (nextOtp) => {
        setOtp(nextOtp);
        if (password && nextOtp.every((digit) => digit !== "")) submit(nextOtp.join(""));
    };

    const handleResend = async () => {
        if (!password) return showToast(t("password_required"));
        try {
            const response = await resendVerification({ email, password });
            showToast(response.message, "success");
            setResendTimer(60);
        } catch (error) {
            showError(error);
        }
    };

    if (!email) return null;

    return (
        <div className="w-full min-h-screen bg-[var(--color-bg)] flex items-center justify-center px-6 py-10">

            <Toast toast={toast} toastVisible={toastVisible} dismissToast={dismissToast} />

            <div className="w-full max-w-lg bg-zinc-900 rounded-3xl border border-zinc-800 p-8 md:p-10">

                <BrandLogo />

                <div className="flex items-center gap-4 mb-8">
                    <div className="w-14 h-14 rounded-full bg-emerald-500/20 border-2 border-emerald-500 flex items-center justify-center flex-shrink-0">
                        <Mail size={22} className="text-emerald-400" />
                    </div>

                    <div>
                        <h1 className="text-white text-2xl font-bold tracking-tight">
                            {t("verify_email_title")}
                        </h1>
                        <p className="text-zinc-400 text-sm">
                            {t("verify_email_description")}
                        </p>
                        <p className="text-emerald-400 text-sm font-medium break-all">
                            {email}
                        </p>
                    </div>
                </div>

                {needsPassword && (
                    <div className="mb-8">
                        <label className="block text-sm font-medium text-zinc-300 mb-2">
                            {t("verify_email_password_label")}
                        </label>
                        <input
                            type="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500"
                        />
                    </div>
                )}

                <VerifyOTPForm
                    otp={otp}
                    setOtp={handleOtpChange}
                    handleVerifyOTP={handleVerify}
                    handleResendOTP={handleResend}
                    loading={loading}
                    resendTimer={resendTimer}
                />

                <p
                    onClick={() => navigate(navigationStrings.LOGIN)}
                    className="text-center text-sm text-emerald-400 hover:text-emerald-300 cursor-pointer transition-colors duration-200 mt-6"
                >
                    {t("back_to_login")}
                </p>

            </div>
        </div>
    );
}

export default VerifyEmail;
