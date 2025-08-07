const mongoose = require('mongoose');

const WorkoutPlanSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: String,
    exercises: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Exercise' }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('WorkoutPlan', WorkoutPlanSchema);
