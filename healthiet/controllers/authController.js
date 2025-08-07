const User = require('../models/User');
const { body, validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const sendEmail = require('../utils/sendEmail'); // Import sendEmail utility

// Registration: email/password
exports.registerUser = async (req, res, next) => {
    // Validate input (add express-validator in route for production)
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required.' });
    }
    try {
        let user = await User.findOne({ email });
        if (user) {
            return res.status(400).json({ message: 'Email already registered.' });
        }
        user = new User({ email, password, role: 'Mentee' });
        await user.save();
        const token = user.getSignedJwtToken();
        res.status(201).json({
            token,
            user: {
                id: user._id,
                email: user.email,
                role: user.role
            }
        });
    } catch (err) {
        next(err);
    }
};

// Login
exports.loginUser = async (req, res, next) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required.' });
    }
    try {
        const user = await User.findOne({ email });
        if (!user) {
            console.log('[LOGIN] Email not found:', email);
            return res.status(400).json({ message: 'Invalid credentials.' });
        }
        let isMatch = false;
        try {
            isMatch = await user.matchPassword(password);
        } catch (err) {
            console.error('[LOGIN] Error during password hash comparison:', err);
            return res.status(500).json({ message: 'Internal error during password check.' });
        }
        if (!isMatch) {
            console.log('[LOGIN] Password mismatch for email:', email);
            return res.status(400).json({ message: 'Invalid credentials.' });
        }
        // Ensure user role is set
        if (!user.role) {
            user.role = 'Mentee';
            await user.save();
        }
        const token = user.getSignedJwtToken();
        res.status(200).json({
            token,
            user: {
                id: user._id,
                email: user.email,
                role: user.role,
                firstName: user.firstName,
                lastName: user.lastName,
                isAdmin: user.isAdmin
            }
        });
    } catch (err) {
        console.error('[LOGIN] Unexpected error:', err);
        res.status(500).json({ message: 'Server error during login.' });
    }
};

// Profile update (authenticated)
exports.updateProfile = async (req, res, next) => {
    try {
        const updates = {};
        const allowedFields = [
            'firstName', 'lastName', 'age', 'gender', 'height', 'weight', 'goals', 
            'bio', 'specialty', 'activityLevel', 'healthConditions', 'fitnessExperience',
            'timezone', 'language', 'notifications', 'certifications', 'experience'
        ];
        
        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        });

        const user = await User.findByIdAndUpdate(
            req.user._id,
            { $set: updates },
            { new: true, runValidators: true }
        ).select('-password');
        
        res.json({ 
            message: 'Profile updated successfully',
            user 
        });
    } catch (err) {
        next(err);
    }
};

// Get current user profile (authenticated)
exports.getMe = async (req, res, next) => {
    try {
        const user = await User.findById(req.user._id).select('-password');
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found.' });
        }
        res.status(200).json({ success: true, user });
    } catch (err) {
        next(err);
    }
};

// Request password reset
exports.requestPasswordReset = async (req, res, next) => {
    try {
        const { email } = req.body;
        if (!email) return res.status(400).json({ message: 'Email is required.' });

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(200).json({ message: 'If that email is registered, a reset link will be sent to your inbox.' });
        }

        // Generate reset token
        const resetToken = crypto.randomBytes(32).toString('hex');
        const resetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');
        user.resetPasswordToken = resetTokenHash;
        user.resetPasswordExpires = Date.now() + 1000 * 60 * 60; // 1 hour
        await user.save();

        // Construct the reset URL for the frontend
        const resetUrl = `${process.env.FRONTEND_URL}/reset_password.html?token=${resetToken}&email=${user.email}`;
        const message = `
            <h1>You have requested a password reset</h1>
            <p>Please go to this link to reset your password:</p>
            <a href="${resetUrl}" clicktracking=off>${resetUrl}</a>
            <p>This link will expire in 1 hour.</p>
            <p>If you did not request this, please ignore this email.</p>
        `;

        try {
            await sendEmail({
                email: user.email,
                subject: 'Healthiet Password Reset Request',
                message: message,
            });
            res.status(200).json({ message: 'If that email is registered, a reset link will be sent to your inbox.' });
        } catch (err) {
            console.error("Error sending password reset email:", err);
            return res.status(500).json({ message: 'Email could not be sent. Please try again later.' });
        }
    } catch (err) {
        next(err);
    }
};

// Reset password
exports.resetPassword = async (req, res, next) => {
    try {
        const { token, email, password } = req.body;
        if (!token || !email || !password) {
            return res.status(400).json({ message: 'Token, email, and new password are required.' });
        }
        const resetTokenHash = crypto.createHash('sha256').update(token).digest('hex');
        const user = await User.findOne({
            email,
            resetPasswordToken: resetTokenHash,
            resetPasswordExpires: { $gt: Date.now() }
        });
        if (!user) {
            return res.status(400).json({ message: 'Invalid or expired reset token.' });
        }
        user.password = password;
        user.resetPasswordToken = undefined;
        user.resetPasswordExpires = undefined;
        await user.save();
        res.status(200).json({ message: 'Password has been reset successfully.' });
    } catch (err) {
        next(err);
    }
};

// Profile photo upload (authenticated)
exports.uploadProfilePhoto = async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'No photo file provided' });
        }

        // Update user's profile photo URL
        const profilePhotoUrl = `/uploads/profiles/${req.file.filename}`;
        
        const user = await User.findByIdAndUpdate(
            req.user._id,
            { profilePhotoUrl },
            { new: true, runValidators: true }
        ).select('-password');

        res.json({ 
            message: 'Profile photo uploaded successfully',
            profilePhotoUrl,
            user 
        });
    } catch (err) {
        next(err);
    }
};