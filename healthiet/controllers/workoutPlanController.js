// workoutPlanController.js

const WorkoutPlan = require('../models/WorkoutPlan');
const Exercise = require('../models/Exercise');

// @desc    Get all workout plans
// @route   GET /api/workout-plans
// @access  Public
exports.getAllWorkoutPlans = async (req, res, next) => {
    try {
        const workoutPlans = await WorkoutPlan.find()
            .populate('exercises')
            .populate('createdBy', 'firstName lastName email');
        res.status(200).json({ success: true, count: workoutPlans.length, data: workoutPlans });
    } catch (err) {
        next(err);
    }
};

// @desc    Get single workout plan by ID
// @route   GET /api/workout-plans/:id
// @access  Public
exports.getWorkoutPlanById = async (req, res, next) => {
    try {
        const workoutPlan = await WorkoutPlan.findById(req.params.id)
            .populate('exercises')
            .populate('createdBy', 'firstName lastName email');
        if (!workoutPlan) {
            return res.status(404).json({ success: false, message: 'Workout plan not found' });
        }
        res.status(200).json({ success: true, data: workoutPlan });
    } catch (err) {
        next(err);
    }
};

// @desc    Create new workout plan
// @route   POST /api/workout-plans
// @access  Private (Admin only)
exports.createWorkoutPlan = async (req, res, next) => {
    try {
        req.body.createdBy = req.user.id;
        const { title, description, exercises } = req.body;
        if (!title || !exercises || !Array.isArray(exercises) || exercises.length === 0) {
            return res.status(400).json({ success: false, message: 'Title and at least one exercise are required, and exercises must be an array of IDs.' });
        }
        const existingExercises = await Exercise.find({ '_id': { $in: exercises } });
        if (existingExercises.length !== exercises.length) {
            return res.status(400).json({ success: false, message: 'One or more provided exercise IDs are invalid.' });
        }
        const workoutPlan = await WorkoutPlan.create(req.body);
        res.status(201).json({ success: true, data: workoutPlan });
    } catch (err) {
        if (err.name === 'ValidationError') {
            const messages = Object.values(err.errors).map(val => val.message);
            return res.status(400).json({ success: false, message: messages.join(', ') });
        }
        // Log unexpected errors for debugging
        console.error('Unexpected error in createWorkoutPlan:', err);
        res.status(500).json({ success: false, message: 'An unexpected error occurred while creating the workout plan.' });
    }
};

// @desc    Update workout plan
// @route   PUT /api/workout-plans/:id
// @access  Private (Admin only)
exports.updateWorkoutPlan = async (req, res, next) => {
    try {
        const { id } = req.params;
        let workoutPlan = await WorkoutPlan.findById(id);
        if (!workoutPlan) {
            return res.status(404).json({ success: false, message: 'Workout plan not found' });
        }
        const allowedUpdates = ['title', 'description', 'exercises'];
        const updates = {};
        for (const key in req.body) {
            if (allowedUpdates.includes(key)) {
                updates[key] = req.body[key];
            }
        }
        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ success: false, message: 'No valid fields to update.' });
        }
        if (updates.exercises && !Array.isArray(updates.exercises)) {
            return res.status(400).json({ success: false, message: 'Exercises must be an array of IDs.' });
        }
        if (updates.exercises && updates.exercises.length > 0) {
            const existingExercises = await Exercise.find({ '_id': { $in: updates.exercises } });
            if (existingExercises.length !== updates.exercises.length) {
                return res.status(400).json({ success: false, message: 'One or more provided exercise IDs are invalid.' });
            }
        }
        workoutPlan = await WorkoutPlan.findByIdAndUpdate(id, { $set: updates }, {
            new: true,
            runValidators: true
        }).populate('exercises');
        res.status(200).json({ success: true, data: workoutPlan });
    } catch (err) {
        if (err.name === 'ValidationError') {
            const messages = Object.values(err.errors).map(val => val.message);
            return res.status(400).json({ success: false, message: messages.join(', ') });
        }
        // Log unexpected errors for debugging
        console.error('Unexpected error in updateWorkoutPlan:', err);
        res.status(500).json({ success: false, message: 'An unexpected error occurred while updating the workout plan.' });
    }
};

// @desc    Delete workout plan
// @route   DELETE /api/workout-plans/:id
// @access  Private (Admin only)
exports.deleteWorkoutPlan = async (req, res, next) => {
    try {
        const { id } = req.params;
        const workoutPlan = await WorkoutPlan.findById(id);
        if (!workoutPlan) {
            return res.status(404).json({ success: false, message: 'Workout plan not found' });
        }
        await workoutPlan.deleteOne();
        res.status(200).json({ success: true, message: 'Workout plan deleted successfully' });
    } catch (err) {
        // Log unexpected errors for debugging
        console.error('Unexpected error in deleteWorkoutPlan:', err);
        res.status(500).json({ success: false, message: 'An unexpected error occurred while deleting the workout plan.' });
    }
};

// Search/filter for workout plans
exports.searchWorkoutPlans = async (req, res) => {
    const { search, difficulty, minWeeks, maxWeeks } = req.query;
    let query = {};
    if (search) query.title = { $regex: search, $options: 'i' };
    if (difficulty) query.difficultyLevel = difficulty;
    if (minWeeks) query.durationWeeks = { ...query.durationWeeks, $gte: Number(minWeeks) };
    if (maxWeeks) query.durationWeeks = { ...query.durationWeeks, $lte: Number(maxWeeks) };
    const plans = await WorkoutPlan.find(query).limit(50);
    res.json({ success: true, data: plans });
};