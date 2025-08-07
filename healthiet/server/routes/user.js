const express = require('express');
const router = express.Router();
const multer = require('multer');
const upload = multer({ dest: 'uploads/' });
const User = require('../models/User');

// ...existing routes...

router.post('/photo', upload.single('photo'), async (req, res) => {
  try {
    // Save file path to user profile in DB
    const userId = req.user.id;
    const photoUrl = `/uploads/${req.file.filename}`;
    await User.findByIdAndUpdate(userId, { profilePhotoUrl: photoUrl });
    res.json({ profilePhotoUrl: photoUrl });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ...existing code...

module.exports = router;