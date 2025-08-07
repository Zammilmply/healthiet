// Create Test User for Password Reset
const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

async function createTestUser() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('📦 Connected to MongoDB');
        
        const testEmail = 'healthietog@gmail.com';
        
        // Check if user already exists
        let user = await User.findOne({ email: testEmail });
        
        if (user) {
            console.log('👤 Test user already exists:', testEmail);
        } else {
            // Create new test user
            user = new User({
                email: testEmail,
                password: 'testpassword123',
                role: 'Mentee',
                firstName: 'Test',
                lastName: 'User'
            });
            
            await user.save();
            console.log('✅ Test user created:', testEmail);
        }
        
        console.log('🔧 You can now test password reset with this email address');
        console.log('📧 Email:', testEmail);
        console.log('🔑 Current password: testpassword123');
        
        process.exit(0);
    } catch (error) {
        console.error('❌ Error creating test user:', error);
        process.exit(1);
    }
}

createTestUser();
