// controllers/calculatorLogController.js
const CalculatorLog = require('../models/CalculatorLog');
const User = require('../models/User');

// @desc    Log a new BMI or Calorie calculation
// @route   POST /api/calculator-logs
// @access  Public (Authenticated users or guests)
exports.logCalculation = async (req, res, next) => {
    try {
        const { calculationType, inputs, results, guestId } = req.body;
        if (!calculationType || !inputs || !results) {
            return res.status(400).json({ success: false, message: 'Calculation type, inputs, and results are required.' });
        }
        if (!['BMI', 'Calorie'].includes(calculationType)) {
            return res.status(400).json({ success: false, message: 'Invalid calculation type.' });
        }
        let logData = { calculationType, inputs, results };
        if (req.user && req.user._id) {
            logData.userId = req.user._id;
        } else if (guestId) {
            logData.guestId = guestId;
        } else {
            return res.status(400).json({ success: false, message: 'User not authenticated and no guestId provided.' });
        }
        const newLog = await CalculatorLog.create(logData);
        res.status(201).json({ success: true, message: 'Calculation logged successfully.', data: newLog });
    } catch (err) {
        if (err.name === 'ValidationError') {
            const messages = Object.values(err.errors).map(val => val.message);
            return res.status(400).json({ success: false, message: messages.join(', ') });
        }
        next(err);
    }
};

// @desc    Get all calculator logs for the authenticated user or guest
// @route   GET /api/calculator-logs/me
// @access  Private (Authenticated user) or guest (with guestId)
exports.getMyCalculationLogs = async (req, res, next) => {
    try {
        let logs = [];
        if (req.user && req.user._id) {
            logs = await CalculatorLog.find({ userId: req.user._id }).sort({ loggedAt: -1 });
        } else if (req.query.guestId) {
            logs = await CalculatorLog.find({ guestId: req.query.guestId }).sort({ loggedAt: -1 });
        } else {
            return res.status(401).json({ success: false, message: 'Not authenticated and no guestId provided.' });
        }
        res.status(200).json({ success: true, count: logs.length, data: logs });
    } catch (err) {
        next(err);
    }
};

// @desc    Admin/Mentor get calculator logs for a specific user
// @route   GET /api/calculator-logs/:userId
// @access  Private (Admin, Mentor)
exports.getLogsByUserId = async (req, res, next) => {
    try {
        const targetUserId = req.params.userId;
        const requestingUser = req.user;
        if (requestingUser.role === 'Mentor') {
            const mentee = await User.findById(targetUserId);
            if (!mentee || !mentee.assignedMentorId || mentee.assignedMentorId.toString() !== requestingUser._id.toString()) {
                return res.status(403).json({ success: false, message: 'Forbidden: You can only view logs of your assigned mentees.' });
            }
        } else if (requestingUser.role !== 'Admin') {
            return res.status(403).json({ success: false, message: 'Forbidden: Insufficient role to view other users\' logs.' });
        }
        const logs = await CalculatorLog.find({ userId: targetUserId }).sort({ loggedAt: -1 });
        res.status(200).json({ success: true, count: logs.length, data: logs });
    } catch (err) {
        next(err);
    }
};
