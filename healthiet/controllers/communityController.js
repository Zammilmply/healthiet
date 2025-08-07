// controllers/communityController.js
const Community = require('../models/Community');
const CommunityMember = require('../models/CommunityMember');
const User = require('../models/User');

// Create a new community (Mentor only)
exports.createCommunity = async (req, res) => {
  try {
    const { name, description, isPublic } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Name is required.' });
    const community = await Community.create({
      name,
      description,
      isPublic: !!isPublic,
      createdBy: req.user._id
    });
    // Add creator as admin member
    await CommunityMember.create({ community: community._id, user: req.user._id, role: 'Admin' });
    res.status(201).json({ success: true, data: community });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to create community.' });
  }
};

// Get all communities (public and those user is a member of)
exports.getCommunities = async (req, res) => {
  try {
    const userId = req.user?._id;
    let query = { $or: [{ isPublic: true }] };
    if (userId) {
      const memberCommunities = await CommunityMember.find({ user: userId }).distinct('community');
      query.$or.push({ _id: { $in: memberCommunities } });
    }
    const communities = await Community.find(query);
    res.json({ success: true, data: communities });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch communities.' });
  }
};

// Join a community (Mentee only, or public)
exports.joinCommunity = async (req, res) => {
  try {
    const { communityId } = req.body;
    if (!communityId) return res.status(400).json({ success: false, message: 'Community ID required.' });
    const community = await Community.findById(communityId);
    if (!community) return res.status(404).json({ success: false, message: 'Community not found.' });
    // Only allow join if public or user is invited
    if (!community.isPublic) {
      // Only allow join if invited (future: implement invitation logic)
      return res.status(403).json({ success: false, message: 'Private community. Invitation required.' });
    }
    // Prevent duplicate join
    const exists = await CommunityMember.findOne({ community: communityId, user: req.user._id });
    if (exists) return res.status(400).json({ success: false, message: 'Already a member.' });
    await CommunityMember.create({ community: communityId, user: req.user._id, role: 'Member' });
    res.json({ success: true, message: 'Joined community.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to join community.' });
  }
};

// Add mentee to community (Mentor only)
exports.addMember = async (req, res) => {
  try {
    const { communityId, userId } = req.body;
    if (!communityId || !userId) return res.status(400).json({ success: false, message: 'Community ID and User ID required.' });
    const community = await Community.findById(communityId);
    if (!community) return res.status(404).json({ success: false, message: 'Community not found.' });
    // Only allow if mentor is admin of this community
    const admin = await CommunityMember.findOne({ community: communityId, user: req.user._id, role: 'Admin' });
    if (!admin) return res.status(403).json({ success: false, message: 'Only community admin can add members.' });
    // Prevent duplicate
    const exists = await CommunityMember.findOne({ community: communityId, user: userId });
    if (exists) return res.status(400).json({ success: false, message: 'User already a member.' });
    await CommunityMember.create({ community: communityId, user: userId, role: 'Member' });
    res.json({ success: true, message: 'Member added.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to add member.' });
  }
};

// Get members of a community (Mentor/Admin only)
exports.getMembers = async (req, res) => {
  try {
    const { communityId } = req.params;
    if (!communityId) return res.status(400).json({ success: false, message: 'Community ID required.' });
    const members = await CommunityMember.find({ community: communityId }).populate('user', 'firstName lastName email role');
    res.json({ success: true, data: members });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch members.' });
  }
};

// Post content to community (Mentor only, stub)
exports.postContent = async (req, res) => {
  // Implement as needed (e.g., announcements, resources)
  res.json({ success: true, message: 'Content posted (stub).' });
};
