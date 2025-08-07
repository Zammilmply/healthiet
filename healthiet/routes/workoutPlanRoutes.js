const express = require('express');
const router = express.Router();
const workoutPlanController = require('../controllers/workoutPlanController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// Public
router.get('/', workoutPlanController.searchWorkoutPlans);
router.get('/:id', workoutPlanController.getWorkoutPlanById);

// Admin
router.post('/', authMiddleware.authenticate, roleMiddleware(['Admin']), workoutPlanController.createWorkoutPlan);
router.put('/:id', authMiddleware.authenticate, roleMiddleware(['Admin']), workoutPlanController.updateWorkoutPlan);
router.delete('/:id', authMiddleware.authenticate, roleMiddleware(['Admin']), workoutPlanController.deleteWorkoutPlan);

module.exports = router;
