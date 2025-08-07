// Test Password Reset Email
const sendEmail = require('./utils/sendEmail');
require('dotenv').config();

async function testPasswordResetEmail() {
    console.log('🧪 Testing Password Reset Email...');
    
    // Simulate the exact email that would be sent during password reset
    const resetToken = 'test-token-123';
    const userEmail = 'healthietog@gmail.com'; // Use your actual email
    const resetUrl = `${process.env.FRONTEND_URL}/reset_password.html?token=${resetToken}&email=${userEmail}`;
    
    const message = `
        <h1>You have requested a password reset</h1>
        <p>Please go to this link to reset your password:</p>
        <a href="${resetUrl}" clicktracking=off>${resetUrl}</a>
        <p>This link will expire in 1 hour.</p>
        <p>If you did not request this, please ignore this email.</p>
    `;

    const emailOptions = {
        email: userEmail,
        subject: 'Healthiet Password Reset Request',
        message: message,
    };
    
    try {
        console.log('📤 Sending password reset email to:', userEmail);
        console.log('🔗 Reset URL:', resetUrl);
        await sendEmail(emailOptions);
        console.log('✅ Password reset email sent successfully!');
    } catch (error) {
        console.log('❌ Password reset email failed:');
        console.error(error.message);
    }
}

// Run the test
testPasswordResetEmail();
