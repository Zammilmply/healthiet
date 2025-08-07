const ChatMessage = require('../models/ChatMessage');
const path = require('path');

// Send a chat message (with optional media upload)
exports.sendMessage = async (req, res) => {
  try {
    const sender = req.user.id;
    const { receiver, message } = req.body;
    let mediaUrl = null;
    
    if (req.file) {
      // Save the uploaded file URL (served statically from /uploads)
      mediaUrl = `/uploads/${req.file.filename}`;
    }
    
    if (!receiver && !req.body.aiMentor) {
      return res.status(400).json({ success: false, error: 'Receiver is required.' });
    }
    
    if (!message || message.trim() === '') {
      return res.status(400).json({ success: false, error: 'Message is required.' });
    }
    
    // Support AI mentor chat (stub)
    if (req.body.aiMentor) {
      // TODO: Integrate with AI mentor logic
      return res.json({ success: true, message: 'AI mentor response (stub)' });
    }
    
    const chatMsg = new ChatMessage({
      sender,
      receiver,
      message: message.trim(),
      mediaUrl
    });
    
    await chatMsg.save();
    
    // Populate sender info for the response
    await chatMsg.populate('sender', 'firstName lastName email');
    
    res.json({ success: true, message: chatMsg });
  } catch (error) {
    console.error('Error sending chat message:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Get chat history between two users
exports.getChatHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const otherUserId = req.params.userId;
    const messages = await ChatMessage.find({
      $or: [
        { sender: userId, receiver: otherUserId },
        { sender: otherUserId, receiver: userId }
      ]
    }).sort({ timestamp: 1 }).populate('sender receiver', 'firstName lastName email');
    res.json({ success: true, messages: messages });
  } catch (error) {
    console.error('Error getting chat history:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Get all chat contacts for the logged-in user
exports.getContacts = async (req, res) => {
  try {
    const userId = req.user.id;
    // Find unique user IDs this user has chatted with
    const sent = await ChatMessage.find({ sender: userId }).distinct('receiver');
    const received = await ChatMessage.find({ receiver: userId }).distinct('sender');
    const contacts = Array.from(new Set([...sent, ...received]));
    res.json({ success: true, data: contacts });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};
