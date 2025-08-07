// controllers/mentorApplicationController.js
const User = require('../models/User');

// @desc    Get all mentor applications
// @route   GET /api/mentor-applications
// @access  Private (Admin only)
exports.getMentorApplications = async (req, res, next) => {
    try {
        // Get all users with pending mentor applications
        const mentorApplications = await User.find({
            mentorApplicationStatus: { $in: ['Pending', 'Approved', 'Rejected'] }
        }).select('-password').sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            applications: mentorApplications
        });
    } catch (err) {
        console.error('Error fetching mentor applications:', err);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch mentor applications'
        });
    }
};

// @desc    Get a specific mentor application by ID
// @route   GET /api/mentor-applications/:id
// @access  Private (Admin only)
exports.getMentorApplicationById = async (req, res, next) => {
    try {
        const { id } = req.params;
        
        const application = await User.findById(id).select('-password');
        
        if (!application) {
            return res.status(404).json({
                success: false,
                message: 'Mentor application not found'
            });
        }

        res.status(200).json({
            success: true,
            application
        });
    } catch (err) {
        console.error('Error fetching mentor application:', err);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch mentor application'
        });
    }
};

// @desc    Approve mentor application
// @route   PUT /api/mentor-applications/approve/:id
// @access  Private (Admin only)
exports.approveMentorApplication = async (req, res, next) => {
    try {
        const { id } = req.params;
        
        const user = await User.findById(id);
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        if (user.mentorApplicationStatus !== 'Pending') {
            return res.status(400).json({
                success: false,
                message: 'Application is not in pending status'
            });
        }

        // Update user to approved mentor
        user.mentorApplicationStatus = 'Approved';
        user.role = 'Mentor';
        await user.save();

        res.status(200).json({
            success: true,
            message: 'Mentor application approved successfully',
            user: {
                id: user._id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                role: user.role,
                mentorApplicationStatus: user.mentorApplicationStatus
            }
        });
    } catch (err) {
        console.error('Error approving mentor application:', err);
        res.status(500).json({
            success: false,
            message: 'Failed to approve mentor application'
        });
    }
};

// @desc    Reject mentor application
// @route   PUT /api/mentor-applications/reject/:id
// @access  Private (Admin only)
exports.rejectMentorApplication = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;
        
        const user = await User.findById(id);
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        if (user.mentorApplicationStatus !== 'Pending') {
            return res.status(400).json({
                success: false,
                message: 'Application is not in pending status'
            });
        }

        // Update user to rejected
        user.mentorApplicationStatus = 'Rejected';
        if (reason) {
            user.rejectionReason = reason;
        }
        await user.save();

        res.status(200).json({
            success: true,
            message: 'Mentor application rejected',
            user: {
                id: user._id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                role: user.role,
                mentorApplicationStatus: user.mentorApplicationStatus
            }
        });
    } catch (err) {
        console.error('Error rejecting mentor application:', err);
        res.status(500).json({
            success: false,
            message: 'Failed to reject mentor application'
        });
    }
};

// @desc    Get pending mentor applications count
// @route   GET /api/mentor-applications/count
// @access  Private (Admin only)
exports.getPendingMentorApplicationsCount = async (req, res, next) => {
    try {
        const count = await User.countDocuments({
            mentorApplicationStatus: 'Pending'
        });

        res.status(200).json({
            success: true,
            count
        });
    } catch (err) {
        console.error('Error getting pending applications count:', err);
        res.status(500).json({
            success: false,
            message: 'Failed to get pending applications count'
        });
    }
};
