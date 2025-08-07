// routes/communityRoutes.js
const express = require('express');
const router = express.Router();
const communityController = require('../controllers/communityController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// Mentor: create community
router.post('/', authMiddleware.authenticate, roleMiddleware(['Mentor']), communityController.createCommunity);
// Get all communities (public + joined)
router.get('/', authMiddleware.authenticate, communityController.getCommunities);
// Mentee: join public community
router.post('/join', authMiddleware.authenticate, roleMiddleware(['Mentee']), communityController.joinCommunity);
// Mentor: add mentee to community
router.post('/add-member', authMiddleware.authenticate, roleMiddleware(['Mentor']), communityController.addMember);
// Mentor/Admin: get members of a community
router.get('/:communityId/members', authMiddleware.authenticate, roleMiddleware(['Mentor', 'Admin']), communityController.getMembers);
// Mentor: post content (stub)
router.post('/:communityId/content', authMiddleware.authenticate, roleMiddleware(['Mentor']), communityController.postContent);

module.exports = router;
