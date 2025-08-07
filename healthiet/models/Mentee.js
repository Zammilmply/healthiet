const mongoose = require('mongoose');

const MenteeSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    firstName: String,
    lastName: String,
    age: Number,
    gender: String,
    height: Number,
    weight: Number,
    goals: [String],
    chatHistory: [{ type: mongoose.Schema.Types.ObjectId, ref: 'ChatMessage' }],
    profilePhotoUrl: String,
}, { timestamps: true });

module.exports = mongoose.model('Mentee', MenteeSchema);
