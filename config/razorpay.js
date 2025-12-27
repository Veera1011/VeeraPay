const Razorpay = require('razorpay');

// Validate Razorpay credentials
if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    console.warn('⚠️  Razorpay credentials not configured');
}

const razorpayInstance = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// Log mode
const isTestMode = process.env.RAZORPAY_KEY_ID?.startsWith('rzp_test');
console.log(`💳 Razorpay initialized in ${isTestMode ? 'TEST' : 'LIVE'} mode`);

module.exports = razorpayInstance;
