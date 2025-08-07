// models/CommunityMember.js
const mongoose = require('mongoose');

const CommunityMemberSchema = new mongoose.Schema({
  community: { type: mongoose.Schema.Types.ObjectId, ref: 'Community', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  role: { type: String, enum: ['Admin', 'Member'], default: 'Member' },
  joinedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('CommunityMember', CommunityMemberSchema);
