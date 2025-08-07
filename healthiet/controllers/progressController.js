// progressController.js

const MenteeProgress = require('../models/MenteeProgress');
const User = require('../models/User');

// Log new progress (Mentee only)
exports.logProgress = async (req, res, next) => {
    try {
        const { weightRecorded, measurements, workoutLog, notes } = req.body;
        const progress = await MenteeProgress.create({
            menteeId: req.user._id,
            weightRecorded,
            measurements,
            workoutLog,
            notes
        });
        res.status(201).json({ success: true, data: progress });
    } catch (err) {
        next(err);
    }
};

// Get progress logs (Mentee: own, Mentor: assigned mentee, Admin: any)
exports.getMenteeProgress = async (req, res, next) => {
    try {
        let menteeId;
        // If route is /me, only allow Mentee to access their own progress
        if (req.path === '/me') {
            if (req.user.role !== 'Mentee') {
                return res.status(403).json({ message: 'Forbidden: Only mentees can access their own progress.' });
            }
            menteeId = req.user._id;
        } else if (req.params.menteeId) {
            // /:menteeId route: Mentor or Admin can access
            if (req.user.role === 'Mentor') {
                // Mentor can only access their assigned mentees
                const mentee = await User.findById(req.params.menteeId);
                if (!mentee || !mentee.assignedMentorId || mentee.assignedMentorId.toString() !== req.user._id.toString()) {
                    return res.status(403).json({ message: 'Forbidden: Not your assigned mentee.' });
                }
                menteeId = req.params.menteeId;
            } else if (req.user.role === 'Admin') {
                menteeId = req.params.menteeId;
            } else {
                return res.status(403).json({ message: 'Forbidden: Only mentors or admins can access this endpoint.' });
            }
        } else {
            return res.status(400).json({ message: 'Mentee ID is required.' });
        }
        const progressLogs = await MenteeProgress.find({ menteeId }).sort({ date: -1 });
        res.status(200).json({ success: true, count: progressLogs.length, data: progressLogs });
    } catch (err) {
        next(err);
    }
};

// Update a progress entry (Mentee only)
exports.updateProgress = async (req, res, next) => {
    try {
        const { id } = req.params;
        const progress = await MenteeProgress.findById(id);
        if (!progress) {
            return res.status(404).json({ message: 'Progress entry not found.' });
        }
        // Only allow the owner to update
        if (progress.menteeId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Forbidden: You can only update your own progress.' });
        }
        const allowedFields = ['weightRecorded', 'measurements', 'workoutLog', 'notes'];
        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) {
                progress[field] = req.body[field];
            }
        });
        await progress.save();
        res.status(200).json({ success: true, data: progress });
    } catch (err) {
        next(err);
    }
};