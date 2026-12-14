const nodemailer = require("nodemailer");
const dotenv = require("dotenv");
dotenv.config();

let transporter;

const getTransporter = () => {
    if (!transporter) {
        transporter = nodemailer.createTransport({
            service: "gmail",
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS,
            },
            connectionTimeout: 10000,
            greetingTimeout: 10000,
            socketTimeout: 15000,
        });
    }
    return transporter;
};

/**
 * Sends email over HTTPS via a Google Apps Script Web App bound to Gmail.
 * Required on platforms like Render Free Tier that block outbound SMTP ports.
 */
const sendViaGoogleScript = async ({ to, subject, text, html }) => {
    const response = await fetch(process.env.GOOGLE_SCRIPT_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
            secret: process.env.GOOGLE_SCRIPT_SECRET || "",
            to,
            subject,
            text,
            html,
        }),
        redirect: "follow",
        signal: AbortSignal.timeout(15000),
    });

    const rawBody = await response.text();
    if (!response.ok) {
        throw new Error(`Google Script HTTP ${response.status}: ${rawBody.slice(0, 200)}`);
    }

    let data;
    try {
        data = JSON.parse(rawBody);
    } catch {
        throw new Error(
            "Google Script returned a non-JSON response. Make sure the Web App is deployed with 'Who has access: Anyone'."
        );
    }

    if (!data.ok) {
        throw new Error(data.error || "Google Script failed to send email");
    }
};

const sendEmail = async (mailOptions) => {
    if (process.env.GOOGLE_SCRIPT_URL) {
        await sendViaGoogleScript(mailOptions);
        return;
    }

    await getTransporter().sendMail({
        from: process.env.EMAIL_USER,
        ...mailOptions,
    });
};


// ==========================================
// 1. SEND OTP EMAIL
// ==========================================

exports.sendOtpEmail = async (email, otp, type) => {
    let subject;
    let heading;
    let message;

    if (type === "account_verification") {
        subject = "Verify Your Account";
        heading = "Welcome!";
        message = "Thank you for creating an account. Please use the OTP below to verify your email address.";
    }
    else if (type === "event_booking") {
        subject = "Verify Your Event Booking";
        heading = "Complete Your Booking";
        message = "Please use the OTP below to verify your email address and proceed with your event booking.";
    }
    else {
        throw new Error("Invalid OTP type");
    }

    const mailOptions = {
        from: process.env.EMAIL_USER,
        to: email,
        subject,
        text: `Your OTP code is ${otp}. It will expire in 5 minutes.`,
        html: `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
            </head>

            <body style="margin:0; padding:0; background-color:#f4f4f4; font-family:Arial,sans-serif;">

                <div style="max-width:600px; margin:30px auto; background:#ffffff; padding:30px; border-radius:8px;">

                    <h2 style="color:#333333; text-align:center;">
                        ${heading}
                    </h2>

                    <p style="color:#555555;">Hi,</p>

                    <p style="color:#555555; line-height:1.6;">
                        ${message}
                    </p>

                    <div style="text-align:center; margin:30px 0;">
                        <span style="display:inline-block; padding:15px 30px; background:#f0f4ff; border-radius:8px; font-size:28px; font-weight:bold; letter-spacing:8px; color:#2563eb;">
                            ${otp}
                        </span>
                    </div>

                    <p style="color:#e74c3c; text-align:center;">
                        This OTP is valid for 5 minutes only.
                    </p>

                    <p style="color:#777777; font-size:13px; line-height:1.6;">
                        If you did not request this OTP, please ignore this email.
                        Do not share this code with anyone.
                    </p>

                    <hr style="border:none; border-top:1px solid #eeeeee; margin:25px 0;">

                    <p style="color:#999999; font-size:12px; text-align:center;">
                        This is an automated email. Please do not reply.
                    </p>

                </div>

            </body>
            </html>
        `,
    };

    try {
        await sendEmail(mailOptions);
        console.log(`OTP email sent to ${email} for ${type}`);
    }
    catch (error) {
        console.error(`Error sending OTP email to ${email}:`, error);
        throw new Error("Failed to send OTP email");
    }
};


// ==========================================
// 2. SEND BOOKING CONFIRMATION EMAIL
// ==========================================

exports.sendBookingEmail = async (email, bookingDetails) => {
    const {
        name,
        eventName,
        bookingId,
        eventDate,
        venue,
        tickets,
        totalAmount,
    } = bookingDetails;

    const mailOptions = {
        from: process.env.EMAIL_USER,
        to: email,
        subject: `Booking Confirmed - ${eventName}`,
        text: `Hi ${name}, your booking for ${eventName} is confirmed. Booking ID: ${bookingId}.`,
        html: `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
            </head>

            <body style="margin:0; padding:0; background-color:#f4f4f4; font-family:Arial,sans-serif;">

                <div style="max-width:600px; margin:30px auto; background:#ffffff; padding:30px; border-radius:8px;">

                    <h2 style="color:#16a34a; text-align:center;">
                        Booking Confirmed!
                    </h2>

                    <p style="color:#555555;">
                        Hi ${name},
                    </p>

                    <p style="color:#555555; font-size:15px; line-height:1.6;">
                        Thank you for booking with us! Your event booking has been successfully confirmed.
                        Here are your booking details:
                    </p>

                    <div style="background:#f8fafc; padding:20px; border-radius:8px; margin:25px 0;">

                        <h3 style="color:#333333; margin-top:0;">
                            ${eventName}
                        </h3>

                        <p><strong>Booking ID:</strong> ${bookingId}</p>
                        <p><strong>Event Date:</strong> ${eventDate}</p>
                        <p><strong>Venue:</strong> ${venue}</p>
                        <p><strong>Number of Tickets:</strong> ${tickets}</p>

                        <hr style="border:none; border-top:1px solid #dddddd;">

                        <p style="font-size:18px; color:#2563eb;">
                            <strong>Total Amount: ₹${totalAmount}</strong>
                        </p>

                    </div>

                    <p style="color:#555555; font-size:14px; line-height:1.6;">
                        Please keep your booking ID for future reference and present it at the event venue if required.
                    </p>

                    <p style="color:#555555; font-size:14px;">
                        We look forward to seeing you!
                    </p>

                    <hr style="border:none; border-top:1px solid #eeeeee; margin:25px 0;">

                    <p style="color:#999999; font-size:12px; text-align:center;">
                        This is an automated email. Please do not reply.
                    </p>

                </div>

            </body>
            </html>
        `,
    };

    try {
        await sendEmail(mailOptions);
        console.log(`Booking confirmation email sent to ${email}`);
    }
    catch (error) {
        console.error(`Error sending booking email to ${email}:`, error);
        throw new Error("Failed to send booking confirmation email");
    }
};
