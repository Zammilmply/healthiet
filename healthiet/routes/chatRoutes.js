const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const authMiddleware = require('../middleware/authMiddleware');
const upload = require('../middleware/multer');

// Dedicated endpoint for sending chat messages (with media upload)
router.post('/send', authMiddleware.authenticate, upload.single('media'), chatController.sendMessage);

// Get chat history between two users
router.get('/history/:userId', authMiddleware.authenticate, chatController.getChatHistory);

// Get all chat contacts for the logged-in user
router.get('/contacts', authMiddleware.authenticate, chatController.getContacts);

module.exports = router;
