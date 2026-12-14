const User = require("../models/User");
const Otp = require("../models/Otp");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { sendOtpEmail } = require("../utils/email");

exports.registerUser = async (req, res) => {
    const { name, email, password } = req.body;

    try {
        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: "User already exists" });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create a new user
        const newUser = await User.create({ name, email, password: hashedPassword, role: "user", isVerified: false });

        // six digit OTP generation
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        await Otp.create({ email, otp, action: "account_verification" });
        await sendOtpEmail(email, otp, "account_verification");
        res.status(201).json({ message: "User registered successfully", userId: newUser._id, email: newUser.email });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

exports.loginUser = async (req, res) => {
    const { email, password } = req.body;

    try {
        const user = await User.findOne({ email });

        if (!user) {
            return res.status(400).json({ message: "Invalid credentials" });
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(400).json({ message: "Invalid credentials" });
        }

        if (!user.isVerified && user.role === "user") {
            const otp = Math.floor(100000 + Math.random() * 900000).toString();
            await Otp.deleteMany({ email, action: "account_verification" }); // Delete any existing OTPs for this email
            await Otp.create({ email, otp, action: "account_verification" });
            await sendOtpEmail(email, otp, "account_verification");
            return res.status(403).json({ message: "Account not verified. OTP sent to email.", userId: user._id, email: user.email });
        }

        const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "1d" });
        res.json({
            _id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            token
        });
    } catch (error) {
        console.error(error); 
        res.status(500).json({ message: "Server error" });
    }
};

exports.verifyOtp = async (req, res) => {
    const { email, otp } = req.body;

    try {
        const otpRecord = await Otp.findOne({ email, otp, action: "account_verification" });
        
        if (!otpRecord) {
            console.log("Invalid or expired OTP for email:", email);
            return res.status(400).json({ message: "Invalid or expired OTP" });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        // Mark user as verified
        await User.updateOne({ email }, { isVerified: true });
        // Delete the OTP record after successful verification
        await Otp.deleteMany({ email, otp, action: "account_verification" });
        const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "1d" });
        res.json({
            message: "Account verified successfully",
            _id: user._id,
            userId: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            token
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
}; 