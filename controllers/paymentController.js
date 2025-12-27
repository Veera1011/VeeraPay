const razorpay = require('../config/razorpay');
const crypto = require('crypto');
const Expense = require('../models/Expense');

/**
 * Create Razorpay order
 * POST /api/payments/create-order
 */
const createOrder = async (req, res) => {
    try {
        const { amount, description } = req.body;

        if (!amount || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid amount'
            });
        }

        const options = {
            amount: amount * 100, // Convert to paise
            currency: 'INR',
            receipt: `receipt_${Date.now()}`,
            notes: {
                userId: req.user._id.toString(),
                description: description || 'Expense payment'
            }
        };

        const order = await razorpay.orders.create(options);

        res.status(200).json({
            success: true,
            order: {
                id: order.id,
                amount: order.amount,
                currency: order.currency,
                receipt: order.receipt
            },
            key: process.env.RAZORPAY_KEY_ID
        });
    } catch (error) {
        console.error('Create order error:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating payment order',
            error: error.message
        });
    }
};

const verifyPayment = async (req, res) => {
    try {
        const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
            description,
            category
        } = req.body;

        // Verify signature
        const sign = razorpay_order_id + '|' + razorpay_payment_id;
        const expectedSign = crypto
            .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
            .update(sign.toString())
            .digest('hex');

        if (razorpay_signature !== expectedSign) {
            return res.status(400).json({
                success: false,
                message: 'Invalid payment signature'
            });
        }

        // Fetch order details to get amount
        const order = await razorpay.orders.fetch(razorpay_order_id);

        // Payment verified - create expense
        const expense = await Expense.create({
            user: req.user._id,
            amount: order.amount / 100, // Convert from paise
            description: description || order.notes.description || 'Payment via Razorpay',
            category: category || order.notes.category || 'Other',
            paymentMethod: 'Razorpay',
            razorpayOrderId: razorpay_order_id,
            razorpayPaymentId: razorpay_payment_id,
            date: Date.now()
        });

        res.status(200).json({
            success: true,
            message: 'Payment verified successfully',
            expense
        });
    } catch (error) {
        console.error('Verify payment error:', error);
        res.status(500).json({
            success: false,
            message: 'Error verifying payment',
            error: error.message
        });
    }
};

/**
 * Get payment history
 * GET /api/payments/history
 */
const getPaymentHistory = async (req, res) => {
    try {
        const payments = await Expense.find({
            user: req.user._id,
            paymentMethod: 'Razorpay'
        }).sort({ date: -1 });

        res.status(200).json({
            success: true,
            count: payments.length,
            payments
        });
    } catch (error) {
        console.error('Get payment history error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching payment history',
            error: error.message
        });
    }
};

module.exports = {
    createOrder,
    verifyPayment,
    getPaymentHistory
};
