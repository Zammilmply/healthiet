const mongoose = require('mongoose');

const AdminSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    firstName: String,
    lastName: String,
    isAdmin: { type: Boolean, default: true },
    profilePhotoUrl: String,
}, { timestamps: true });

module.exports = mongoose.model('Admin', AdminSchema);
