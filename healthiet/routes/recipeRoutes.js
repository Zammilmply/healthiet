const express = require('express');
const router = express.Router();
const recipeController = require('../controllers/recipeController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// Public
router.get('/', recipeController.searchRecipes);
router.get('/:id', recipeController.getRecipeById);

// Admin
router.post('/', authMiddleware.authenticate, roleMiddleware(['Admin']), recipeController.createRecipe);
router.put('/:id', authMiddleware.authenticate, roleMiddleware(['Admin']), recipeController.updateRecipe);
router.delete('/:id', authMiddleware.authenticate, roleMiddleware(['Admin']), recipeController.deleteRecipe);

module.exports = router;
