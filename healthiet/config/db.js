const mongoose = require('mongoose');
const User = require('../models/User');
const bcrypt = require('bcryptjs');

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGO_URI);
        console.log(`MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);

        // --- Admin Initialization Logic ---
        const adminEmail = process.env.ADMIN_EMAIL || 'admin@healthiet.com';
        const adminPassword = process.env.ADMIN_PASSWORD || 'adminpassword123';
        let admin = await User.findOne({ email: adminEmail, role: 'Admin' });
        if (!admin) {
            console.log('No Admin user found. Initializing a default Admin user...');
            admin = new User({
                email: adminEmail,
                password: adminPassword, // plain text, will be hashed by pre-save hook
                role: 'Admin',
                isAdmin: true,
                firstName: 'Admin',
                lastName: 'User',
            });
            await admin.save();
            console.log(`Default Admin user '${adminEmail}' created successfully!`);
        } else {
            console.log(`Admin user '${adminEmail}' already exists.`);
        }
    } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
    }
};

module.exports = connectDB;
