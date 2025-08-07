const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const UserSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['Public', 'Mentee', 'Mentor', 'Admin'], default: 'Mentee' },
    firstName: String,
    lastName: String,
    age: Number,
    gender: String,
    height: Number,
    weight: Number,
    goals: [String],
    specialty: [String],
    bio: String,
    mentorApplicationStatus: { type: String, enum: ['None', 'Pending', 'Approved', 'Rejected'], default: 'None' },
    profilePhotoUrl: { type: String },
    isAdmin: { type: Boolean, default: false },
    resetPasswordToken: String,
    resetPasswordExpires: Date,
    // Mentor assignment fields
    assignedMentorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // For mentees
    assignedMentees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], // For mentors
    mentorAssignmentHistory: [{
        mentorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        assignedAt: { type: Date, default: Date.now },
        unassignedAt: Date,
        reason: String
    }]
}, { timestamps: true });

UserSchema.pre('save', async function(next) {
    if (!this.isModified('password')) return next();
    this.password = await bcrypt.hash(this.password, 10);
    next();
});

UserSchema.methods.matchPassword = async function(enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

UserSchema.methods.getSignedJwtToken = function() {
    return jwt.sign(
        { id: this._id, role: this.role },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
    );
};

module.exports = mongoose.model('User', UserSchema);
