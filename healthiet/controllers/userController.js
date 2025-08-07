const User = require('../models/User');
const ChatMessage = require('../models/ChatMessage');
const Community = require('../models/Community');
const CommunityMember = require('../models/CommunityMember');
const bcrypt = require('bcryptjs'); // Needed for hashing password in createUser if not handled by pre-save hook

// --- USER MANAGEMENT --- //

// @desc    Admin gets all users
// @route   GET /api/users
// @access  Private (Admin only)
exports.getAllUsers = async (req, res, next) => {
    try {
        const { role } = req.query;
        // If role=Mentor, allow any authenticated user to fetch mentors
        if (role === 'Mentor') {
            const mentors = await User.find({ role: 'Mentor' }).select('-password');
            return res.status(200).json({ success: true, users: mentors });
        }
        // Only Admins can fetch all users or other roles
        if (req.user.role !== 'Admin') {
            return res.status(403).json({ success: false, message: 'Forbidden' });
        }
        const users = await User.find().select('-password');
        res.status(200).json({ success: true, users });
    } catch (err) {
        next(err);
    }
};

// @desc    Admin creates a new user
// @route   POST /api/users
// @access  Private (Admin only)
exports.createUser = async (req, res, next) => {
    try {
        const { email, password, role, firstName, lastName, age, gender, height, weight, goals, specialty, bio } = req.body;

        // Basic validation for essential fields
        if (!email || !password || !role) {
            return res.status(400).json({ message: 'Email, password, and role are required.' });
        }

        // Check if user with this email already exists
        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ message: 'User with this email already exists.' });
        }

        // Create user object based on role
        const userData = { email, password, role, firstName, lastName };

        if (role === 'Mentee') {
            Object.assign(userData, { age, gender, height, weight, goals });
        } else if (role === 'Mentor') {
            Object.assign(userData, { specialty, bio });
        }
        // Admin role doesn't require specific additional fields here, but can be added if needed

        const user = await User.create(userData);

        // Respond with created user (excluding password)
        res.status(201).json({
            success: true,
            data: {
                id: user._id,
                email: user.email,
                role: user.role,
                firstName: user.firstName,
                lastName: user.lastName
                // ... other relevant fields based on role
            }
        });

    } catch (err) {
        // Log unexpected errors for debugging
        console.error('Unexpected error in createUser:', err);
        res.status(500).json({ message: 'An unexpected error occurred while creating the user.' });
    }
};

// @desc    Admin updates any user
// @route   PUT /api/users/:id
// @access  Private (Admin only)
exports.updateUser = async (req, res, next) => {
    try {
        const { id } = req.params;
        const updates = req.body;

        // Prevent direct password update through this route for security
        if (updates.password) {
            return res.status(400).json({ message: 'Password cannot be updated directly through this route. Use a dedicated password reset/change feature.' });
        }
        // Prevent direct role change for Admin's own account via this route to avoid accidental lockout
        if (req.user.role === 'Admin' && req.user._id.toString() === id && updates.role && updates.role !== 'Admin') {
             return res.status(403).json({ message: 'Admin cannot change their own role via this endpoint.' });
        }

        // Filter allowed fields to prevent arbitrary updates
        const allowedFields = [
            'email', 'role', 'firstName', 'lastName', 'age', 'gender', 'height', 'weight',
            'goals', 'specialty', 'bio', 'mentorApplicationStatus'
        ];
        const filteredUpdates = {};
        allowedFields.forEach(field => {
            if (updates[field] !== undefined) {
                filteredUpdates[field] = updates[field];
            }
        });

        const user = await User.findByIdAndUpdate(id, filteredUpdates, {
            new: true, // Return the updated document
            runValidators: true // Run schema validators on update
        }).select('-password'); // Exclude password from response

        if (!user) {
            return res.status(404).json({ message: 'User not found.' });
        }

        res.status(200).json({ success: true, data: user });

    } catch (err) {
        // Log unexpected errors for debugging
        console.error('Unexpected error in updateUser:', err);
        res.status(500).json({ message: 'An unexpected error occurred while updating the user.' });
    }
};

// @desc    Admin deletes a user
// @route   DELETE /api/users/:id
// @access  Private (Admin only)
exports.deleteUser = async (req, res, next) => {
    try {
        const { id } = req.params;

        // Prevent admin from deleting their own account (optional, but good practice)
        if (req.user._id.toString() === id) {
            return res.status(400).json({ message: 'Admin cannot delete their own account.' });
        }

        const user = await User.findByIdAndDelete(id);

        if (!user) {
            return res.status(404).json({ message: 'User not found.' });
        }

        res.status(200).json({ success: true, message: 'User deleted successfully.' });

    } catch (err) {
        // Log unexpected errors for debugging
        console.error('Unexpected error in deleteUser:', err);
        res.status(500).json({ message: 'An unexpected error occurred while deleting the user.' });
    }
};

// @desc    Mentor/Admin gets specific mentee details
// @route   GET /api/users/:id
// @access  Private (Mentor, Admin)
exports.getMenteeDetails = async (req, res, next) => {
    try {
        const { id } = req.params; // This 'id' is the mentee's user ID

        const mentee = await User.findById(id).select('-password'); // Exclude password

        if (!mentee) {
            return res.status(404).json({ message: 'Mentee not found.' });
        }

        // Authorization check for Mentors: A mentor can view any mentee
        if (req.user.role === 'Mentor') {
            // Mentors can view any mentee details
        }

        // Ensure the found user is actually a mentee
        if (mentee.role !== 'Mentee') {
            return res.status(400).json({ message: 'User is not a mentee.' });
        }

        res.status(200).json({ success: true, data: mentee });

    } catch (err) {
        // Log unexpected errors for debugging
        console.error('Unexpected error in getMenteeDetails:', err);
        res.status(500).json({ message: 'An unexpected error occurred while retrieving mentee details.' });
    }
};

// @desc    Public: get user profile by ID (no auth, safe fields only)
// @route   GET /api/users/public/:id
// @access  Public
exports.getPublicUserProfile = async (req, res, next) => {
    try {
        const { id } = req.params;
        // Only select public-safe fields
        const user = await User.findById(id).select('firstName lastName email role specialty bio profilePhotoUrl mentorApplicationStatus');
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found.' });
        }
        res.status(200).json({ success: true, data: user });
    } catch (err) {
        console.error('Unexpected error in getPublicUserProfile:', err);
        res.status(500).json({ success: false, message: 'An unexpected error occurred.' });
    }
};

// AI-powered plan generation (stub)
exports.generateAIPlan = async (req, res) => {
    // This is a stub. Integrate with AI/ML service as needed.
    const { age, gender, height, weight, goals, activityLevel, preferences } = req.body;
    // Example: Generate a simple plan based on input
    const plan = {
        title: `Personalized Plan for ${req.user.firstName}`,
        description: `A plan tailored for your goal: ${goals && goals[0]}`,
        weeks: 4,
        workouts: [
            { day: 'Monday', exercises: ['Push-ups', 'Squats', 'Plank'] },
            { day: 'Wednesday', exercises: ['Jogging', 'Lunges', 'Sit-ups'] },
            { day: 'Friday', exercises: ['Yoga', 'Burpees', 'Mountain Climbers'] }
        ]
    };
    // Save to DB and link to user (stub)
    res.json({ success: true, plan });
};

// Messaging (for legacy API compatibility, now handled by chatController)
exports.sendMessage = async (req, res) => {
    try {
        const { receiverId, message } = req.body;
        if (!receiverId || !message) return res.status(400).json({ success: false, message: 'Receiver and message required.' });
        const sender = await User.findById(req.user._id);
        const receiver = await User.findById(receiverId);
        if (!sender || !receiver) return res.status(404).json({ success: false, message: 'User not found.' });
        // Allow chat between any users
        const chat = await ChatMessage.create({ sender: sender._id, receiver: receiver._id, message });
        return res.json({ success: true, data: chat });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Failed to send message.' });
    }
};

exports.getConversations = async (req, res) => {
    try {
        const myId = req.user._id;
        const messages = await ChatMessage.find({ $or: [ { sender: myId }, { receiver: myId } ] });
        const contactIds = new Set();
        messages.forEach(msg => {
          if (msg.sender.toString() !== myId.toString()) contactIds.add(msg.sender.toString());
          if (msg.receiver.toString() !== myId.toString()) contactIds.add(msg.receiver.toString());
        });
        const contacts = await User.find({ _id: { $in: Array.from(contactIds) } }, 'firstName lastName email role');
        res.json({ success: true, data: contacts });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Failed to fetch contacts.' });
    }
};

exports.getConversationWithUser = async (req, res) => {
    try {
        const { otherUserId } = req.params;
        const myId = req.user._id;
        const me = await User.findById(myId);
        const other = await User.findById(otherUserId);
        if (!me || !other) return res.status(404).json({ success: false, message: 'User not found.' });
        // Allow chat history between any users
        const messages = await ChatMessage.find({
            $or: [
              { sender: myId, receiver: otherUserId },
              { sender: otherUserId, receiver: myId }
            ]
          }).sort({ timestamp: 1 });
          return res.json({ success: true, data: messages });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Failed to fetch chat history.' });
    }
};

// --- COMMUNITY MANAGEMENT --- //

// @desc    Mentor creates a new community
// @route   POST /api/users/communities
// @access  Private (Mentor only)
exports.createCommunity = async (req, res) => {
    try {
        const { name, description, isPublic } = req.body;
        if (!name) return res.status(400).json({ success: false, message: 'Community name is required.' });
        const community = await Community.create({
            name,
            description,
            isPublic: !!isPublic,
            createdBy: req.user._id
        });
        // Add creator as admin member
        await CommunityMember.create({
            community: community._id,
            user: req.user._id,
            role: 'Admin'
        });
        res.status(201).json({ success: true, data: community });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Failed to create community.' });
    }
};

// @desc    Mentor adds a mentee to a community
// @route   POST /api/users/communities/:communityId/add-member
// @access  Private (Mentor only)
exports.addCommunityMember = async (req, res) => {
    try {
        const { communityId } = req.params;
        const { userId } = req.body;
        if (!userId) return res.status(400).json({ success: false, message: 'User ID required.' });
        const community = await Community.findById(communityId);
        if (!community) return res.status(404).json({ success: false, message: 'Community not found.' });
        // Only allow mentor who created the community to add members
        if (String(community.createdBy) !== String(req.user._id)) {
            return res.status(403).json({ success: false, message: 'Only the community creator can add members.' });
        }
        const existing = await CommunityMember.findOne({ community: communityId, user: userId });
        if (existing) return res.status(400).json({ success: false, message: 'User already a member.' });
        await CommunityMember.create({ community: communityId, user: userId, role: 'Member' });
        res.status(200).json({ success: true, message: 'Member added.' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Failed to add member.' });
    }
};

// @desc    Get all communities (public or where user is a member)
// @route   GET /api/users/communities
// @access  Private (any authenticated user)
exports.getCommunities = async (req, res) => {
    try {
        const userId = req.user._id;
        // Public communities or where user is a member
        const memberCommunities = await CommunityMember.find({ user: userId }).select('community');
        const memberCommunityIds = memberCommunities.map(m => m.community);
        const communities = await Community.find({
            $or: [
                { isPublic: true },
                { _id: { $in: memberCommunityIds } }
            ]
        });
        res.status(200).json({ success: true, data: communities });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Failed to fetch communities.' });
    }
};

// @desc    Get members of a community
// @route   GET /api/users/communities/:communityId/members
// @access  Private (community member or admin)
exports.getCommunityMembers = async (req, res) => {
    try {
        const { communityId } = req.params;
        const isMember = await CommunityMember.findOne({ community: communityId, user: req.user._id });
        if (!isMember) return res.status(403).json({ success: false, message: 'Not a member of this community.' });
        const members = await CommunityMember.find({ community: communityId }).populate('user', 'firstName lastName email role');
        res.status(200).json({ success: true, data: members });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Failed to fetch members.' });
    }
};

// Community challenges
exports.getChallenges = async (req, res) => {
    // ...implement challenge list logic...
    res.json({ success: true, challenges: [] });
};
exports.createChallenge = async (req, res) => {
    // ...implement challenge creation logic...
    res.json({ success: true });
};
exports.joinChallenge = async (req, res) => {
    // ...implement join challenge logic...
    res.json({ success: true });
};
exports.logChallengeProgress = async (req, res) => {
    // ...implement challenge progress logging...
    res.json({ success: true });
};
exports.getChallengeLeaderboard = async (req, res) => {
    // ...implement leaderboard logic...
    res.json({ success: true, leaderboard: [] });
};

// --- MENTOR ASSIGNMENT FUNCTIONALITY --- //

// @desc    Mentee assigns a mentor
// @route   POST /api/users/assign-mentor
// @access  Private (Mentee only)
exports.assignMentor = async (req, res, next) => {
    try {
        const { mentorId } = req.body;
        const menteeId = req.user.id;

        // Validate that the user is a mentee
        if (req.user.role !== 'Mentee') {
            return res.status(403).json({ success: false, message: 'Only mentees can assign mentors' });
        }

        // Validate mentor exists and is actually a mentor
        const mentor = await User.findById(mentorId);
        if (!mentor || mentor.role !== 'Mentor') {
            return res.status(404).json({ success: false, message: 'Mentor not found or invalid' });
        }

        // Get the mentee
        const mentee = await User.findById(menteeId);
        if (!mentee) {
            return res.status(404).json({ success: false, message: 'Mentee not found' });
        }

        // If mentee already has a mentor, add to history and remove from current mentor's list
        if (mentee.assignedMentorId) {
            const currentMentor = await User.findById(mentee.assignedMentorId);
            if (currentMentor) {
                // Remove mentee from current mentor's list
                currentMentor.assignedMentees = currentMentor.assignedMentees.filter(
                    id => !id.equals(menteeId)
                );
                await currentMentor.save();
            }

            // Add to history
            mentee.mentorAssignmentHistory.push({
                mentorId: mentee.assignedMentorId,
                unassignedAt: new Date(),
                reason: 'Changed mentor'
            });
        }

        // Assign new mentor
        mentee.assignedMentorId = mentorId;
        mentee.mentorAssignmentHistory.push({
            mentorId: mentorId,
            assignedAt: new Date()
        });

        // Add mentee to mentor's list
        if (!mentor.assignedMentees.includes(menteeId)) {
            mentor.assignedMentees.push(menteeId);
        }

        await mentee.save();
        await mentor.save();

        res.status(200).json({ 
            success: true, 
            message: 'Mentor assigned successfully',
            mentor: {
                id: mentor._id,
                firstName: mentor.firstName,
                lastName: mentor.lastName,
                email: mentor.email,
                specialty: mentor.specialty,
                bio: mentor.bio,
                profilePhotoUrl: mentor.profilePhotoUrl
            }
        });
    } catch (err) {
        next(err);
    }
};

// @desc    Get available mentors for assignment
// @route   GET /api/users/available-mentors
// @access  Private (Mentee only)
exports.getAvailableMentors = async (req, res, next) => {
    try {
        // Find all active mentors
        const mentors = await User.find({ 
            role: 'Mentor',
            mentorApplicationStatus: { $in: ['Approved', 'Active'] }
        }).select('-password').sort({ createdAt: -1 });

        // Add mentee count for each mentor
        const mentorsWithStats = mentors.map(mentor => ({
            ...mentor.toObject(),
            menteeCount: mentor.assignedMentees ? mentor.assignedMentees.length : 0
        }));

        res.status(200).json({ 
            success: true, 
            mentors: mentorsWithStats 
        });
    } catch (err) {
        next(err);
    }
};

// @desc    Get mentee's current mentor
// @route   GET /api/users/my-mentor
// @access  Private (Mentee only)
exports.getMyMentor = async (req, res, next) => {
    try {
        const mentee = await User.findById(req.user.id).populate('assignedMentorId', '-password');
        
        if (!mentee.assignedMentorId) {
            return res.status(200).json({ 
                success: true, 
                mentor: null 
            });
        }

        res.status(200).json({ 
            success: true, 
            mentor: mentee.assignedMentorId 
        });
    } catch (err) {
        next(err);
    }
};

// @desc    Get mentor's assigned mentees
// @route   GET /api/users/my-mentees
// @access  Private (Mentor only)
exports.getMyMentees = async (req, res, next) => {
    try {
        if (req.user.role !== 'Mentor') {
            return res.status(403).json({ success: false, message: 'Only mentors can access this endpoint' });
        }

        const mentor = await User.findById(req.user.id).populate('assignedMentees', '-password');
        
        res.status(200).json({ 
            success: true, 
            mentees: mentor.assignedMentees || [] 
        });
    } catch (err) {
        next(err);
    }
};

// @desc    Unassign mentor (mentee removes their mentor)
// @route   DELETE /api/users/unassign-mentor
// @access  Private (Mentee only)
exports.unassignMentor = async (req, res, next) => {
    try {
        const menteeId = req.user.id;

        if (req.user.role !== 'Mentee') {
            return res.status(403).json({ success: false, message: 'Only mentees can unassign mentors' });
        }

        const mentee = await User.findById(menteeId);
        if (!mentee || !mentee.assignedMentorId) {
            return res.status(404).json({ success: false, message: 'No mentor assigned' });
        }

        // Remove mentee from mentor's list
        const mentor = await User.findById(mentee.assignedMentorId);
        if (mentor) {
            mentor.assignedMentees = mentor.assignedMentees.filter(
                id => !id.equals(menteeId)
            );
            await mentor.save();
        }

        // Add to history
        mentee.mentorAssignmentHistory.push({
            mentorId: mentee.assignedMentorId,
            unassignedAt: new Date(),
            reason: 'Mentee unassigned'
        });

        // Remove assignment
        mentee.assignedMentorId = undefined;
        await mentee.save();

        res.status(200).json({ 
            success: true, 
            message: 'Mentor unassigned successfully' 
        });
    } catch (err) {
        next(err);
    }
};

// @desc    Get mentor assignment history
// @route   GET /api/users/mentor-history
// @access  Private (Mentee only)
exports.getMentorHistory = async (req, res, next) => {
    try {
        const mentee = await User.findById(req.user.id)
            .populate('mentorAssignmentHistory.mentorId', 'firstName lastName email specialty');
        
        res.status(200).json({ 
            success: true, 
            history: mentee.mentorAssignmentHistory || [] 
        });
    } catch (err) {
        next(err);
    }
};

// @desc    Apply to become a mentor
// @route   POST /api/users/apply-mentor
// @access  Private (Mentee only)
exports.applyToBecomeMentor = async (req, res, next) => {
    try {
        const { specialty, bio, experience, qualifications } = req.body;
        const userId = req.user.id;

        // Check if user is a mentee
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ 
                success: false, 
                message: 'User not found' 
            });
        }

        if (user.role !== 'Mentee') {
            return res.status(400).json({ 
                success: false, 
                message: 'Only mentees can apply to become mentors' 
            });
        }

        // Check if already applied or is already a mentor
        if (user.mentorApplicationStatus === 'Pending') {
            return res.status(400).json({ 
                success: false, 
                message: 'You have already submitted a mentor application' 
            });
        }

        if (user.mentorApplicationStatus === 'Approved' || user.role === 'Mentor') {
            return res.status(400).json({ 
                success: false, 
                message: 'You are already a mentor' 
            });
        }

        // Validate required fields
        if (!specialty || !bio) {
            return res.status(400).json({ 
                success: false, 
                message: 'Specialty and bio are required for mentor application' 
            });
        }

        // Update user with mentor application data
        user.specialty = Array.isArray(specialty) ? specialty : [specialty];
        user.bio = bio;
        user.mentorApplicationStatus = 'Pending';
        
        // Store additional application data if provided
        if (experience) user.experience = experience;
        if (qualifications) user.qualifications = qualifications;

        await user.save();

        res.status(200).json({ 
            success: true, 
            message: 'Mentor application submitted successfully! You will be notified once it\'s reviewed.',
            data: {
                mentorApplicationStatus: user.mentorApplicationStatus,
                specialty: user.specialty,
                bio: user.bio
            }
        });
    } catch (err) {
        console.error('Error in mentor application:', err);
        next(err);
    }
};

// @desc    Get mentor application status
// @route   GET /api/users/mentor-application-status
// @access  Private
exports.getMentorApplicationStatus = async (req, res, next) => {
    try {
        const user = await User.findById(req.user.id)
            .select('mentorApplicationStatus specialty bio role');
        
        if (!user) {
            return res.status(404).json({ 
                success: false, 
                message: 'User not found' 
            });
        }

        res.status(200).json({ 
            success: true, 
            data: {
                mentorApplicationStatus: user.mentorApplicationStatus,
                specialty: user.specialty,
                bio: user.bio,
                role: user.role,
                canApply: user.role === 'Mentee' && user.mentorApplicationStatus === 'None'
            }
        });
    } catch (err) {
        next(err);
    }
};


