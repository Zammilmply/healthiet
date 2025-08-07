const mongoose = require('mongoose');

const MentorSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    firstName: String,
    lastName: String,
    specialty: [String],
    bio: String,
    profilePhotoUrl: String,
    assignedMentees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Mentee' }],
    mentorApplicationStatus: { type: String, enum: ['None', 'Pending', 'Approved', 'Rejected'], default: 'None' },
}, { timestamps: true });

module.exports = mongoose.model('Mentor', MentorSchema);
