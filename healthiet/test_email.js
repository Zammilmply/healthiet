// Test Email Functionality
const sendEmail = require('./utils/sendEmail');
require('dotenv').config();

async function testEmail() {
    console.log('🧪 Testing Email Functionality...');
    console.log('📧 Email Configuration:');
    console.log(`  Host: ${process.env.EMAIL_HOST}`);
    console.log(`  Port: ${process.env.EMAIL_PORT}`);
    console.log(`  User: ${process.env.EMAIL_USER}`);
    console.log(`  From: ${process.env.EMAIL_FROM}`);
    
    // Test email data
    const testEmailOptions = {
        email: 'test@example.com', // Replace with your test email
        subject: 'Healthiet Test Email',
        message: `
            <h1>🎉 Email System Test</h1>
            <p>This is a test email from your Healthiet application!</p>
            <p>If you receive this, your nodemailer setup is working correctly.</p>
            <hr>
            <p><small>Sent at: ${new Date().toLocaleString()}</small></p>
        `
    };
    
    try {
        console.log('\n📤 Attempting to send test email...');
        await sendEmail(testEmailOptions);
        console.log('✅ Email sent successfully!');
    } catch (error) {
        console.log('❌ Email sending failed:');
        console.error(error.message);
        
        // Check common issues
        if (error.message.includes('Authentication failed')) {
            console.log('\n💡 Possible solutions:');
            console.log('  - Check EMAIL_USER and EMAIL_PASS in .env');
            console.log('  - Use App Password for Gmail (not regular password)');
            console.log('  - Enable 2FA and generate app password');
        }
    }
}

// Run the test
testEmail();
