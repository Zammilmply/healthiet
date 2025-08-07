const mongoose = require('mongoose');
const User = require('../models/User');
const bcrypt = require('bcrypt');

async function createAdmin() {
  await mongoose.connect('mongodb://localhost/your-db-name');
  const passwordHash = await bcrypt.hash('adminpassword', 10);
  const admin = new User({
    name: 'Admin',
    email: 'admin@example.com',
    password: passwordHash,
    isAdmin: true,
  });
  await admin.save();
  console.log('Admin user created');
  mongoose.disconnect();
}

createAdmin();
