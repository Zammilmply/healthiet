const mongoose = require('mongoose');

const ExerciseSchema = new mongoose.Schema({
    name: { type: String, required: true },
    description: String,
    muscleGroup: String,
    equipment: String
}, { timestamps: true });

module.exports = mongoose.model('Exercise', ExerciseSchema);
