const mongoose = require('mongoose');

const UsageLogSchema = new mongoose.Schema({
    sessionId: {
        type: String,
        required: true,
        index: true
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: false,
        index: true
    },
    userRole: {
        type: String,
        enum: ['Mentee', 'Mentor', 'Admin', 'Guest'],
        required: false
    },
    eventType: {
        type: String,
        required: true,
        index: true // Add index for faster filtering
    },
    pageUrl: {
        type: String,
        required: true
    },
    // Enhanced details structure for better tracking
    details: {
        // For calculator usage
        calculatorType: String,  // 'BMI', 'CALORIE', 'BODY_FAT'
        inputs: Object,          // Calculator input values
        results: Object,         // Calculator results
        
        // For page tracking
        timeSpent: Number,       // Time spent on page in milliseconds
        referrer: String,        // Previous page
        
        // For feature usage
        featureName: String,     // 'diet-plan', 'workout-plan', 'mentor-chat'
        actionDetails: Object,   // Specific action data
        
        // For file/content interactions
        contentId: String,       // Recipe ID, workout plan ID, etc.
        contentType: String,     // 'recipe', 'workout', 'article'
        
        // General additional data
        metadata: Object
    },
    timestamp: {
        type: Date,
        default: Date.now,
        index: true
    },
    // Add IP and user agent for better analytics
    ipAddress: String,
    userAgent: String
}, { timestamps: false });

module.exports = mongoose.model('UsageLog', UsageLogSchema);
