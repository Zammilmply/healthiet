// models/CalculatorLog.js
const mongoose = require('mongoose');

const CalculatorLogSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: false
    },
    guestId: {
        type: String,
        required: false
    },
    calculationType: {
        type: String,
        enum: ['BMI', 'Calorie'],
        required: true
    },
    inputs: {
        type: Object,
        required: true
    },
    results: {
        type: Object,
        required: true
    },
    loggedAt: {
        type: Date,
        default: Date.now
    }
}, { timestamps: true });

// Custom validation: require at least one of userId or guestId
CalculatorLogSchema.pre('validate', function(next) {
    if (!this.userId && !this.guestId) {
        this.invalidate('userId', 'Either userId or guestId is required.');
        this.invalidate('guestId', 'Either userId or guestId is required.');
    }
    next();
});

module.exports = mongoose.model('CalculatorLog', CalculatorLogSchema);
