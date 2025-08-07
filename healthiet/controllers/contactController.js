// contactController.js

const ContactMessage = require('../models/ContactMessage');

// @desc    Submit a new contact form message
// @route   POST /api/contact
// @access  Public
exports.submitContactForm = async (req, res, next) => {
    try {
        const { name, email, subject, message } = req.body;
        if (!name || !email || !subject || !message) {
            return res.status(400).json({ success: false, message: 'All fields (Name, Email, Subject, Message) are required.' });
        }
        const newMessage = await ContactMessage.create({ name, email, subject, message });
        res.status(201).json({ success: true, message: 'Your message has been sent successfully. We will get back to you soon!', data: newMessage });
    } catch (err) {
        if (err.name === 'ValidationError') {
            const messages = Object.values(err.errors).map(val => val.message);
            return res.status(400).json({ success: false, message: messages.join(', ') });
        }
        // Log unexpected errors for debugging
        console.error('Unexpected error in submitContactForm:', err);
        res.status(500).json({ success: false, message: 'An unexpected error occurred while submitting your message.' });
    }
};

// @desc    Admin gets all contact messages
// @route   GET /api/admin/contact
// @access  Private (Admin only)
exports.getAllContactMessages = async (req, res, next) => {
    try {
        const messages = await ContactMessage.find().sort({ createdAt: -1 });
        res.status(200).json({ success: true, count: messages.length, data: messages });
    } catch (err) {
        // Log unexpected errors for debugging
        console.error('Unexpected error in getAllContactMessages:', err);
        res.status(500).json({ success: false, message: 'An unexpected error occurred while retrieving messages.' });
    }
};

// @desc    Admin marks a contact message as read
// @route   PUT /api/admin/contact/:id/read
// @access  Private (Admin only)
exports.markAsRead = async (req, res, next) => {
    try {
        const { id } = req.params;
        const message = await ContactMessage.findById(id);
        if (!message) {
            return res.status(404).json({ success: false, message: 'Contact message not found.' });
        }
        message.isRead = true;
        await message.save();
        res.status(200).json({ success: true, message: 'Message marked as read.', data: message });
    } catch (err) {
        // Log unexpected errors for debugging
        console.error('Unexpected error in markAsRead:', err);
        res.status(500).json({ success: false, message: 'An unexpected error occurred while marking the message as read.' });
    }
};