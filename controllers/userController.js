const User = require('../models/User');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const { forgotPasswordSchema, resetPasswordSchema } = require('../validations/authValidation');
const responseHelper = require('../utils/responseHelper')

exports.register = async (req, res, next) => {
    try {
        const { username, password, phone, email, address } = req.body;

        const existingUser = await User.findOne({ email: email.toLowerCase() });
        if (existingUser) {
            return responseHelper.error(res, 'Email is already used.', null, 400)
        }

        const hashed = await bcrypt.hash(password, 10);

        const user = await User.create({
            username,
            email: email.toLowerCase(),
            password: hashed,
            phone,
            address,
        });

        const token = jwt.sign({ id: user._id }, process.env.APP_SECRET, { expiresIn: '7d' });

        return responseHelper.success(res, 'Registration successful', { token, user: { id: user._id, username: user.username, email: user.email } }, 201)
    } catch (error) {
        next(error);
    }
};

exports.login = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return responseHelper.error(res, 'Wrong email or password.', null, 400)

        const match = await bcrypt.compare(password, user.password);
    if (!match) return responseHelper.error(res, 'Wrong email or password.', null, 400)

    const token = jwt.sign({ id: user._id }, process.env.APP_SECRET, { expiresIn: '7d' });
    return responseHelper.success(res, 'Login successful', { token })
    } catch (err) {
        next(err);
    }
};

exports.account = async (req, res, next) => {
    return responseHelper.success(res, 'Account fetched', { user: req.user })
};

// POST /forgot-password
exports.forgotPassword = async (req, res, next) => {
    try {
        await forgotPasswordSchema.validateAsync(req.body);
        const { email } = req.body;
        const user = await User.findOne({ email: email.toLowerCase() });

        // Do not reveal whether user exists. If exists, create token and send email.
        if (user) {
            const token = crypto.randomBytes(20).toString('hex');
            user.resetPasswordToken = token;
            user.resetPasswordExpires = Date.now() + 3600000; // 1 hour
            await user.save();

                    const resetUrl = `${process.env.PROTOCOL || 'http'}://${process.env.HOST || 'localhost'}:${process.env.PORT || 3000}/reset-password?token=${token}`;

                    // If SMTP is configured, send the reset email. Otherwise, log the reset URL (dev).
                    if (process.env.MAIL_HOST) {
                        try {
                            const transporter = nodemailer.createTransport({
                                host: process.env.MAIL_HOST,
                                port: parseInt(process.env.MAIL_PORT || '587', 10),
                                secure: process.env.MAIL_SECURE === 'true',
                                auth: process.env.MAIL_USER ? { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS } : undefined
                            });

                            const mailOptions = {
                                from: process.env.MAIL_FROM || 'no-reply@example.com',
                                to: user.email,
                                subject: 'Password reset',
                                text: `You requested a password reset. Use the following link to reset your password (valid 1 hour): ${resetUrl}`
                            };

                            await transporter.sendMail(mailOptions);
                        } catch (e) {
                            console.error('Failed to send reset email:', e);
                            console.log('Reset URL (dev):', resetUrl);
                        }
                    } else {
                        // development fallback: always log the reset URL
                        console.log('Reset URL (dev):', resetUrl);
                    }
        }

    // Always return 200 to avoid leaking whether email exists
    return responseHelper.success(res, 'If that email exists, a reset link has been sent.')
    } catch (err) {
        next(err);
    }
};

// POST /reset-password
exports.resetPassword = async (req, res, next) => {
    try {
        await resetPasswordSchema.validateAsync(req.body);
        const { token, password } = req.body;
        const user = await User.findOne({ resetPasswordToken: token, resetPasswordExpires: { $gt: Date.now() } });
    if (!user) return responseHelper.error(res, 'Token invalid or expired', null, 400)

    const hashed = await bcrypt.hash(password, 10);
    user.password = hashed;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    return responseHelper.success(res, 'Password has been reset')
    } catch (err) {
        next(err);
    }
};