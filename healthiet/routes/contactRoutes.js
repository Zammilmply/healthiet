const express = require('express');
const router = express.Router();
const contactController = require('../controllers/contactController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// Public
router.post('/', contactController.submitContactForm);

// Admin
router.get('/', authMiddleware.authenticate, roleMiddleware(['Admin']), contactController.getAllContactMessages);
router.put('/:id/read', authMiddleware.authenticate, roleMiddleware(['Admin']), contactController.markAsRead);

module.exports = router;
