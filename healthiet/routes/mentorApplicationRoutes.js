const express = require('express');
const router = express.Router();
const mentorApplicationController = require('../controllers/mentorApplicationController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// Admin routes for mentor applications
router.get('/', 
    authMiddleware.authenticate, 
    roleMiddleware(['Admin']), 
    mentorApplicationController.getMentorApplications
);

router.get('/count', 
    authMiddleware.authenticate, 
    roleMiddleware(['Admin']), 
    mentorApplicationController.getPendingMentorApplicationsCount
);

router.get('/:id', 
    authMiddleware.authenticate, 
    roleMiddleware(['Admin']), 
    mentorApplicationController.getMentorApplicationById
);

router.put('/approve/:id', 
    authMiddleware.authenticate, 
    roleMiddleware(['Admin']), 
    mentorApplicationController.approveMentorApplication
);

router.put('/reject/:id', 
    authMiddleware.authenticate, 
    roleMiddleware(['Admin']), 
    mentorApplicationController.rejectMentorApplication
);

module.exports = router;