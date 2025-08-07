// recipeController.js

const Recipe = require('../models/Recipe');

// @desc    Get all recipes
// @route   GET /api/recipes
// @access  Public
exports.getAllRecipes = async (req, res, next) => {
    try {
        const recipes = await Recipe.find().populate('createdBy', 'firstName lastName email');
        res.status(200).json({ success: true, count: recipes.length, data: recipes });
    } catch (err) {
        next(err);
    }
};

// @desc    Get single recipe by ID
// @route   GET /api/recipes/:id
// @access  Public
exports.getRecipeById = async (req, res, next) => {
    try {
        const recipe = await Recipe.findById(req.params.id).populate('createdBy', 'firstName lastName email');
        if (!recipe) {
            return res.status(404).json({ success: false, message: 'Recipe not found' });
        }
        res.status(200).json({ success: true, data: recipe });
    } catch (err) {
        next(err);
    }
};

// @desc    Create new recipe
// @route   POST /api/recipes
// @access  Private (Admin only)
exports.createRecipe = async (req, res, next) => {
    try {
        req.body.createdBy = req.user.id;
        const { title, description, ingredients, instructions } = req.body;

        if (!title || !ingredients || !instructions) {
            return res.status(400).json({ success: false, message: 'Title, ingredients, and instructions are required.' });
        }
        if (!Array.isArray(ingredients)) {
            return res.status(400).json({ success: false, message: 'Ingredients must be an array.' });
        }

        const recipe = await Recipe.create(req.body);
        res.status(201).json({ success: true, data: recipe });
    } catch (err) {
        if (err.name === 'ValidationError') {
            const messages = Object.values(err.errors).map(val => val.message);
            return res.status(400).json({ success: false, message: messages.join(', ') });
        }
        // Log unexpected errors for debugging
        console.error('Unexpected error in createRecipe:', err);
        res.status(500).json({ success: false, message: 'An unexpected error occurred while creating the recipe.' });
    }
};

// @desc    Update recipe
// @route   PUT /api/recipes/:id
// @access  Private (Admin only)
exports.updateRecipe = async (req, res, next) => {
    try {
        const { id } = req.params;
        let recipe = await Recipe.findById(id);

        if (!recipe) {
            return res.status(404).json({ success: false, message: 'Recipe not found' });
        }

        const allowedUpdates = ['title', 'description', 'ingredients', 'instructions'];
        const updates = {};
        for (const key in req.body) {
            if (allowedUpdates.includes(key)) {
                updates[key] = req.body[key];
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ success: false, message: 'No valid fields to update.' });
        }

        recipe = await Recipe.findByIdAndUpdate(id, { $set: updates }, {
            new: true,
            runValidators: true
        });

        res.status(200).json({ success: true, data: recipe });
    } catch (err) {
        if (err.name === 'ValidationError') {
            const messages = Object.values(err.errors).map(val => val.message);
            return res.status(400).json({ success: false, message: messages.join(', ') });
        }
        // Log unexpected errors for debugging
        console.error('Unexpected error in updateRecipe:', err);
        res.status(500).json({ success: false, message: 'An unexpected error occurred while updating the recipe.' });
    }
};

// @desc    Delete recipe
// @route   DELETE /api/recipes/:id
// @access  Private (Admin only)
exports.deleteRecipe = async (req, res, next) => {
    try {
        const { id } = req.params;
        const recipe = await Recipe.findById(id);

        if (!recipe) {
            return res.status(404).json({ success: false, message: 'Recipe not found' });
        }

        await recipe.deleteOne();
        res.status(200).json({ success: true, message: 'Recipe deleted successfully' });
    } catch (err) {
        // Log unexpected errors for debugging
        console.error('Unexpected error in deleteRecipe:', err);
        res.status(500).json({ success: false, message: 'An unexpected error occurred while deleting the recipe.' });
    }
};

// Search/filter for recipes
exports.searchRecipes = async (req, res) => {
    const { search, cuisine, mealType, minCalories, maxCalories } = req.query;
    let query = {};
    if (search) query.title = { $regex: search, $options: 'i' };
    if (cuisine) query.cuisineType = cuisine;
    if (mealType) query.mealType = mealType;
    if (minCalories) query.calories = { ...query.calories, $gte: Number(minCalories) };
    if (maxCalories) query.calories = { ...query.calories, $lte: Number(maxCalories) };
    const recipes = await Recipe.find(query).limit(50);
    res.json({ success: true, data: recipes });
};