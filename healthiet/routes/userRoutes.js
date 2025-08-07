const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// Admin routes
router.post('/', authMiddleware.authenticate, roleMiddleware(['Admin']), userController.createUser);
router.put('/:id', authMiddleware.authenticate, roleMiddleware(['Admin']), userController.updateUser);
router.delete('/:id', authMiddleware.authenticate, roleMiddleware(['Admin']), userController.deleteUser);

// Mentor assignment routes
router.post('/assign-mentor', authMiddleware.authenticate, roleMiddleware(['Mentee']), userController.assignMentor);
router.delete('/unassign-mentor', authMiddleware.authenticate, roleMiddleware(['Mentee']), userController.unassignMentor);
router.get('/available-mentors', authMiddleware.authenticate, roleMiddleware(['Mentee']), userController.getAvailableMentors);
router.get('/my-mentor', authMiddleware.authenticate, roleMiddleware(['Mentee']), userController.getMyMentor);
router.get('/my-mentees', authMiddleware.authenticate, roleMiddleware(['Mentor']), userController.getMyMentees);
router.get('/mentor-history', authMiddleware.authenticate, roleMiddleware(['Mentee']), userController.getMentorHistory);

// Mentor application routes
router.post('/apply-mentor', authMiddleware.authenticate, roleMiddleware(['Mentee']), userController.applyToBecomeMentor);
router.get('/mentor-application-status', authMiddleware.authenticate, userController.getMentorApplicationStatus);

// Mentor/Admin: get mentee details
router.get('/:id', authMiddleware.authenticate, roleMiddleware(['Admin', 'Mentor']), userController.getMenteeDetails);

// Allow any authenticated user to fetch mentors, but only Admins can fetch all users
router.get('/', authMiddleware.authenticate, userController.getAllUsers);

// Public: get user profile by ID (no auth required)
router.get('/public/:id', userController.getPublicUserProfile);

// AI-powered plan generation (stub)
router.post('/generate-ai-plan', authMiddleware.authenticate, roleMiddleware(['Mentee']), userController.generateAIPlan);

// Messaging
router.post('/messages', authMiddleware.authenticate, userController.sendMessage);
router.get('/messages/conversations', authMiddleware.authenticate, userController.getConversations);
router.get('/messages/:otherUserId', authMiddleware.authenticate, userController.getConversationWithUser);

// Community challenges
router.get('/challenges', userController.getChallenges);
router.post('/challenges', authMiddleware.authenticate, roleMiddleware(['Admin']), userController.createChallenge);
router.post('/challenges/:id/join', authMiddleware.authenticate, userController.joinChallenge);
router.post('/challenges/:id/log', authMiddleware.authenticate, userController.logChallengeProgress);
router.get('/challenges/:id/leaderboard', userController.getChallengeLeaderboard);

// Community management
router.post('/communities', authMiddleware.authenticate, roleMiddleware(['Mentor']), userController.createCommunity);
router.post('/communities/:communityId/add-member', authMiddleware.authenticate, roleMiddleware(['Mentor']), userController.addCommunityMember);
router.get('/communities', authMiddleware.authenticate, userController.getCommunities);
router.get('/communities/:communityId/members', authMiddleware.authenticate, userController.getCommunityMembers);

module.exports = router;
