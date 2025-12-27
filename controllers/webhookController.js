const crypto = require('crypto');
const Expense = require('../models/Expense');
const User = require('../models/User');
const { categorizeExpense } = require('../services/aiService');

/**
 * Handle Razorpay webhook events
 * POST /api/webhook/razorpay
 */
const handleRazorpayWebhook = async (req, res) => {
    try {
        // Verify webhook signature
        const webhookSignature = req.headers['x-razorpay-signature'];
        const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

        if (!webhookSecret) {
            console.warn('⚠️  Webhook secret not configured');
            return res.status(500).json({
                success: false,
                message: 'Webhook secret not configured'
            });
        }

        // Create expected signature
        const expectedSignature = crypto
            .createHmac('sha256', webhookSecret)
            .update(JSON.stringify(req.body))
            .digest('hex');

        // Verify signature
        if (webhookSignature !== expectedSignature) {
            console.error('❌ Invalid webhook signature');
            return res.status(400).json({
                success: false,
                message: 'Invalid webhook signature'
            });
        }

        console.log('✅ Webhook signature verified');

        const event = req.body.event;
        const payload = req.body.payload;

        // Handle different event types
        switch (event) {
            case 'payment.captured':
                await handlePaymentCaptured(payload);
                break;

            case 'payment.failed':
                await handlePaymentFailed(payload);
                break;

            case 'subscription.charged':
                await handleSubscriptionCharged(payload);
                break;

            default:
                console.log(`Unhandled event type: ${event}`);
        }

        res.status(200).json({
            success: true,
            message: 'Webhook processed successfully'
        });
    } catch (error) {
        console.error('Webhook error:', error);
        res.status(500).json({
            success: false,
            message: 'Error processing webhook',
            error: error.message
        });
    }
};

/**
 * Handle payment captured event
 */
const handlePaymentCaptured = async (payload) => {
    try {
        const payment = payload.payment.entity;
        const userId = payment.notes?.userId;

        if (!userId) {
            console.warn('No userId in payment notes');
            return;
        }

        // Check if expense already exists
        const existingExpense = await Expense.findOne({
            razorpayPaymentId: payment.id
        });

        if (existingExpense) {
            console.log('Expense already exists for this payment');
            return;
        }

        const amount = payment.amount / 100; // Convert from paise
        const description = payment.notes?.description || payment.description || 'Payment via Razorpay';

        // Use AI to categorize
        const aiResult = await categorizeExpense(description, amount);

        // Create expense
        const expense = await Expense.create({
            user: userId,
            amount,
            description,
            category: aiResult.category,
            paymentMethod: 'Razorpay',
            razorpayPaymentId: payment.id,
            razorpayOrderId: payment.order_id,
            isRecurring: aiResult.isRecurring,
            aiInsights: aiResult,
            date: new Date(payment.created_at * 1000)
        });

        console.log(`✅ Created expense from payment: ${expense._id}`);
    } catch (error) {
        console.error('Error handling payment captured:', error);
    }
};

/**
 * Handle payment failed event
 */
const handlePaymentFailed = async (payload) => {
    try {
        const payment = payload.payment.entity;
        console.log(`❌ Payment failed: ${payment.id}`, payment.error_description);

        // You can implement notification logic here
        // e.g., send email to user about failed payment
    } catch (error) {
        console.error('Error handling payment failed:', error);
    }
};

/**
 * Handle subscription charged event
 */
const handleSubscriptionCharged = async (payload) => {
    try {
        const subscription = payload.subscription.entity;
        const payment = payload.payment.entity;
        const userId = subscription.notes?.userId;

        if (!userId) {
            console.warn('No userId in subscription notes');
            return;
        }

        const amount = payment.amount / 100;
        const description = subscription.notes?.description || `Subscription: ${subscription.plan_id}`;

        // Use AI to categorize
        const aiResult = await categorizeExpense(description, amount);

        // Create recurring expense
        const expense = await Expense.create({
            user: userId,
            amount,
            description,
            category: aiResult.category,
            paymentMethod: 'Razorpay',
            razorpayPaymentId: payment.id,
            isRecurring: true,
            recurringFrequency: 'Monthly',
            aiInsights: aiResult,
            date: new Date(payment.created_at * 1000)
        });

        console.log(`✅ Created recurring expense: ${expense._id}`);
    } catch (error) {
        console.error('Error handling subscription charged:', error);
    }
};

module.exports = {
    handleRazorpayWebhook
};
