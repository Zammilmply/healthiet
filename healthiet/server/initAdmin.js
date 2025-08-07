const User = require('./models/User');
const bcrypt = require('bcrypt');

async function initAdmin() {
  const adminEmail = 'admin@healthiet.com';
  const adminPassword = 'adminpassword';
  let admin = await User.findOne({ email: adminEmail, isAdmin: true });
  if (!admin) {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    admin = new User({
      name: 'Admin',
      email: adminEmail,
      password: passwordHash,
      isAdmin: true,
    });
    await admin.save();
    console.log('Admin user created:');
  } else {
    console.log('Admin user already exists:');
  }
  console.log(`Email: ${adminEmail}`);
  console.log(`Password: ${adminPassword}`);
}

module.exports = initAdmin;
