const express = require('express');
const router = express.Router();
const progressController = require('../controllers/progressController');
const authMiddleware = require('../middleware/authMiddleware');

// Mentee logs progress
router.post('/', authMiddleware.authenticate, progressController.logProgress);

// Mentee views own progress
router.get('/me', authMiddleware.authenticate, progressController.getMenteeProgress);

// Mentor/Admin views mentee progress
router.get('/:menteeId', authMiddleware.authenticate, progressController.getMenteeProgress);

// Mentee updates progress
router.put('/:id', authMiddleware.authenticate, progressController.updateProgress);

module.exports = router;
