const mongoose = require('mongoose');

const budgetSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    category: {
        type: String,
        enum: ['Food', 'Transport', 'Shopping', 'Bills', 'Entertainment', 'Healthcare', 'Education', 'Investment', 'Other'],
        required: true
    },
    limit: {
        type: Number,
        required: [true, 'Please provide a budget limit'],
        min: [0, 'Limit must be positive']
    },
    period: {
        type: String,
        enum: ['Monthly', 'Yearly'],
        default: 'Monthly'
    },
    alertThreshold: {
        type: Number,
        default: 80, // Alert when 80% of budget is used
        min: 0,
        max: 100
    },
    alertEnabled: {
        type: Boolean,
        default: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

// Update timestamp on save
budgetSchema.pre('save', function (next) {
    this.updatedAt = Date.now();
    next();
});

// Ensure one budget per category per user
budgetSchema.index({ user: 1, category: 1 }, { unique: true });

module.exports = mongoose.model('Budget', budgetSchema);
