import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

export const sendEmail = async (email, otp) => {
    const mailOptions = {
        from: `"ShopAI" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: "ShopAI Password Reset OTP",
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
                
                <h2 style="color:#10b981; text-align:center;">
                    ShopAI Password Reset
                </h2>

                <p>Hello,</p>

                <p>
                    We received a request to reset your ShopAI account password.
                </p>

                <p>
                    Use the OTP below to continue:
                </p>

                <div style="text-align:center; margin:30px 0;">
                    <span style="
                        display:inline-block;
                        background:#10b981;
                        color:white;
                        font-size:32px;
                        letter-spacing:8px;
                        padding:16px 32px;
                        border-radius:10px;
                        font-weight:bold;
                    ">
                        ${otp}
                    </span>
                </div>

                <p>
                    This OTP is valid for
                    <strong>5 minutes</strong>.
                </p>

                <p>
                    If you did not request a password reset,
                    you can safely ignore this email.
                </p>

                <hr>

                <p style="font-size:12px;color:gray;">
                    © ShopAI
                </p>

            </div>
        `,
    };

    await transporter.sendMail(mailOptions);
};

// Sent after signup (and when a code is requested again): proves the person owns the address.
export const sendVerificationEmail = async (email, otp) => {
    const mailOptions = {
        from: `"ShopAI" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: "Verify your ShopAI email address",
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">

                <h2 style="color:#10b981; text-align:center;">
                    Verify your email
                </h2>

                <p>Hello,</p>

                <p>
                    Someone used this email address to create a ShopAI account.
                    Enter the code below on the verification page to confirm it is yours:
                </p>

                <div style="text-align:center; margin:30px 0;">
                    <span style="
                        display:inline-block;
                        background:#10b981;
                        color:white;
                        font-size:32px;
                        letter-spacing:8px;
                        padding:16px 32px;
                        border-radius:10px;
                        font-weight:bold;
                    ">
                        ${otp}
                    </span>
                </div>

                <p>
                    This code is valid for
                    <strong>10 minutes</strong>.
                </p>

                <p>
                    If you did not create a ShopAI account, ignore this email:
                    nothing happens unless the code is entered together with the account's password.
                </p>

                <hr>

                <p style="font-size:12px;color:gray;">
                    © ShopAI
                </p>

            </div>
        `,
    };

    await transporter.sendMail(mailOptions);
};
