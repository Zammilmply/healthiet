const mongoose = require('mongoose');

const MenteeProgressSchema = new mongoose.Schema({
    menteeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: Date, default: Date.now },
    weightRecorded: Number,
    measurements: Object,
    workoutLog: String,
    notes: String
}, { timestamps: true });

module.exports = mongoose.model('MenteeProgress', MenteeProgressSchema);
