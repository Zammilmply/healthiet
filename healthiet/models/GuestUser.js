const mongoose = require('mongoose');

const GuestUserSchema = new mongoose.Schema({
    guestId: { type: String, required: true, unique: true },
    sessionId: String,
    createdAt: { type: Date, default: Date.now },
    lastActive: { type: Date, default: Date.now }
});

module.exports = mongoose.model('GuestUser', GuestUserSchema);
