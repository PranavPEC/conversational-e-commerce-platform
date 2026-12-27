export const isValidPassword = (password) => {
    if (password.length < 8) {
        return "Password must be at least 8 characters long.";
    }

    if (!/[A-Z]/.test(password)) {
        return "Password must contain at least one uppercase letter.";
    }

    if (!/[a-z]/.test(password)) {
        return "Password must contain at least one lowercase letter.";
    }

    if (!/[0-9]/.test(password)) {
        return "Password must contain at least one number.";
    }

    if (!/[!@#$%^&*(),.?\":{}|<>]/.test(password)) {
        return "Password must contain at least one special character.";
    }

    return null;
};

// True only when EVERY value is a plain string. Request bodies can carry objects or arrays
// where we expect text; checking the type is the second line of defence next to
// rejectOperatorKeys (it also gives a clean 400 instead of a confusing 500).
export const areStrings = (...values) => values.every((value) => typeof value === "string");

// Emails are case-insensitive in practice ("Pranav@Mail.com" and "pranav@mail.com" are the same
// mailbox), so we always store and search them trimmed and in lower case.
export const normalizeEmail = (email) => email.trim().toLowerCase();

// Deliberately simple: something@something.tld with no spaces, at most 254 characters (the real
// limit). It accepts everything the frontend's check accepts, and only a confirmation email can
// prove an address actually works.
export const isValidEmail = (email) => email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
