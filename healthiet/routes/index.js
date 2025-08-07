const express = require('express');
const router = express.Router();

router.use('/auth', require('./authRoutes'));
router.use('/users', require('./userRoutes'));
router.use('/recipes', require('./recipeRoutes'));
router.use('/workout-plans', require('./workoutPlanRoutes'));
router.use('/progress', require('./progressRoutes'));
router.use('/contact', require('./contactRoutes'));
router.use('/calculator-logs', require('./calculatorLogRoutes'));
router.use('/usage-logs', require('./usageLogRoutes'));
router.use('/communities', require('./communityRoutes'));
router.use('/logs', require('./logRoutes'));
router.use('/chat', require('./chatRoutes'));
router.use('/mentor-applications', require('./mentorApplicationRoutes'));

module.exports = router;
