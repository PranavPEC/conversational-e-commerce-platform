import bcryptjs from "bcryptjs";

// The password check AND its lockout counter, in one place. Login uses it, and so do the
// email-verification endpoints (they also ask for the password), so none of them can be used
// to guess passwords without limit.
export const MAX_LOGIN_ATTEMPTS = 5;
export const LOCK_TIME = 15 * 60 * 1000; // 15 minutes

// Returns null when the password is right. Otherwise returns { status, message }: what to send back.
// It keeps the counters up to date and saves the user.
export const checkPassword = async (user, password) => {
    if (user.lockUntil && user.lockUntil > Date.now()) {
        const minutesLeft = Math.ceil((user.lockUntil - Date.now()) / (60 * 1000));
        return { status: 429, message: `Too many login attempts. Please try again after ${minutesLeft} minutes.` };
    }

    const match = await bcryptjs.compare(password, user.password);
    if (!match) {
        user.loginAttempts = (user.loginAttempts || 0) + 1;
        if (user.loginAttempts >= MAX_LOGIN_ATTEMPTS) {
            user.lockUntil = Date.now() + LOCK_TIME;
            user.loginAttempts = 0; // Reset attempts after locking
            await user.save();
            return { status: 429, message: `Too many login attempts. Please try again after 15 minutes.` };
        }
        await user.save();
        const attemptsLeft = MAX_LOGIN_ATTEMPTS - user.loginAttempts;
        return { status: 400, message: `Invalid Password . ${attemptsLeft} attempts left before account lock.` };
    }

    user.loginAttempts = 0;
    user.lockUntil = undefined;
    await user.save();
    return null;
};
