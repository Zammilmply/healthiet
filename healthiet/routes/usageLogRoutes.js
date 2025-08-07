const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const usageLogController = require('../controllers/usageLogController');

// Public: Log a usage event (guests and authenticated users)
router.post('/', usageLogController.logUsageEvent);

// Admin: Get all usage logs (optionally filter by user, event type, page URL, date range)
router.get('/', authMiddleware.authenticate, roleMiddleware(['Admin']), usageLogController.getUsageLogs);

module.exports = router;
