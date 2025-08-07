// routes/calculatorLogRoutes.js
const express = require('express');
const router = express.Router();
const calculatorLogController = require('../controllers/calculatorLogController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// Log a new calculation (authenticated users only)
router.post('/', authMiddleware.authenticate, calculatorLogController.logCalculation);

// Get my own calculation logs (authenticated user only)
router.get('/me', authMiddleware.authenticate, calculatorLogController.getMyCalculationLogs);

// Admin/Mentor get logs for a specific user
router.get('/:userId', authMiddleware.authenticate, roleMiddleware(['Admin', 'Mentor']), calculatorLogController.getLogsByUserId);

module.exports = router;
