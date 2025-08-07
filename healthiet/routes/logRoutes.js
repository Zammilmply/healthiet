const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const usageLogController = require('../controllers/usageLogController');

// Admin analytics endpoints
router.get('/analytics/users', authMiddleware.authenticate, roleMiddleware(['Admin']), usageLogController.getUserAnalytics);
router.get('/analytics/mentors', authMiddleware.authenticate, roleMiddleware(['Admin']), usageLogController.getMentorAnalytics);
router.get('/analytics/logs', authMiddleware.authenticate, roleMiddleware(['Admin']), usageLogController.getRecentUsageLogs);
// Chart data endpoints for admin dashboard
router.get('/analytics/user-growth', authMiddleware.authenticate, roleMiddleware(['Admin']), usageLogController.getUserGrowthChart);
router.get('/analytics/user-distribution', authMiddleware.authenticate, roleMiddleware(['Admin']), usageLogController.getUserDistributionChart);
// Activity logging endpoint
router.post('/activity', usageLogController.logActivity);

module.exports = router;
