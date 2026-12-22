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
