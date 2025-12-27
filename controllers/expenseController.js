const Expense = require('../models/Expense');
const { categorizeExpense } = require('../services/veerapayAgent');
const { isValidAmount, isValidDate } = require('../utils/validators');

/**
 * Create new expense
 * POST /api/expenses
 */
const createExpense = async (req, res) => {
    try {
        const { amount, description, date, paymentMethod, tags, category } = req.body;

        // Validate input
        if (!amount || !description) {
            return res.status(400).json({
                success: false,
                message: 'Please provide amount and description'
            });
        }

        if (!isValidAmount(amount)) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid amount'
            });
        }

        // Use AI to categorize if category not provided
        let expenseCategory = category;
        let aiInsights = null;

        if (!category) {
            const aiResult = await categorizeExpense({ description, amount });
            expenseCategory = aiResult.category;
            aiInsights = aiResult;
        }

        // Create expense
        const expense = await Expense.create({
            user: req.user._id,
            amount,
            description,
            category: expenseCategory,
            date: date || Date.now(),
            paymentMethod: paymentMethod || 'Other',
            tags: tags || [],
            isRecurring: aiInsights?.isRecurring || false,
            aiInsights
        });

        res.status(201).json({
            success: true,
            message: 'Expense created successfully',
            expense
        });
    } catch (error) {
        console.error('Create expense error:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating expense',
            error: error.message
        });
    }
};

/**
 * Get all expenses for user
 * GET /api/expenses
 */
const getExpenses = async (req, res) => {
    try {
        const { category, startDate, endDate, page = 1, limit = 50 } = req.query;

        // Build query
        const query = { user: req.user._id };

        if (category) {
            query.category = category;
        }

        if (startDate || endDate) {
            query.date = {};
            if (startDate) query.date.$gte = new Date(startDate);
            if (endDate) query.date.$lte = new Date(endDate);
        }

        // Execute query with pagination
        const expenses = await Expense.find(query)
            .sort({ date: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const count = await Expense.countDocuments(query);

        res.status(200).json({
            success: true,
            count,
            totalPages: Math.ceil(count / limit),
            currentPage: page,
            expenses
        });
    } catch (error) {
        console.error('Get expenses error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching expenses',
            error: error.message
        });
    }
};

/**
 * Get single expense
 * GET /api/expenses/:id
 */
const getExpense = async (req, res) => {
    try {
        const expense = await Expense.findOne({
            _id: req.params.id,
            user: req.user._id
        });

        if (!expense) {
            return res.status(404).json({
                success: false,
                message: 'Expense not found'
            });
        }

        res.status(200).json({
            success: true,
            expense
        });
    } catch (error) {
        console.error('Get expense error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching expense',
            error: error.message
        });
    }
};

/**
 * Update expense
 * PUT /api/expenses/:id
 */
const updateExpense = async (req, res) => {
    try {
        const { amount, description, category, date, paymentMethod, tags } = req.body;

        const expense = await Expense.findOne({
            _id: req.params.id,
            user: req.user._id
        });

        if (!expense) {
            return res.status(404).json({
                success: false,
                message: 'Expense not found'
            });
        }

        // Update fields
        if (amount !== undefined) expense.amount = amount;
        if (description !== undefined) expense.description = description;
        if (category !== undefined) expense.category = category;
        if (date !== undefined) expense.date = date;
        if (paymentMethod !== undefined) expense.paymentMethod = paymentMethod;
        if (tags !== undefined) expense.tags = tags;

        await expense.save();

        res.status(200).json({
            success: true,
            message: 'Expense updated successfully',
            expense
        });
    } catch (error) {
        console.error('Update expense error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating expense',
            error: error.message
        });
    }
};

/**
 * Delete expense
 * DELETE /api/expenses/:id
 */
const deleteExpense = async (req, res) => {
    try {
        const expense = await Expense.findOneAndDelete({
            _id: req.params.id,
            user: req.user._id
        });

        if (!expense) {
            return res.status(404).json({
                success: false,
                message: 'Expense not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Expense deleted successfully'
        });
    } catch (error) {
        console.error('Delete expense error:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting expense',
            error: error.message
        });
    }
};

/**
 * Get expenses by category
 * GET /api/expenses/category/:category
 */
const getExpensesByCategory = async (req, res) => {
    try {
        const expenses = await Expense.find({
            user: req.user._id,
            category: req.params.category
        }).sort({ date: -1 });

        const total = expenses.reduce((sum, exp) => sum + exp.amount, 0);

        res.status(200).json({
            success: true,
            category: req.params.category,
            count: expenses.length,
            total,
            expenses
        });
    } catch (error) {
        console.error('Get expenses by category error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching expenses',
            error: error.message
        });
    }
};

/**
 * Get recurring expenses
 * GET /api/expenses/recurring
 */
const getRecurringExpenses = async (req, res) => {
    try {
        const expenses = await Expense.find({
            user: req.user._id,
            isRecurring: true
        }).sort({ date: -1 });

        res.status(200).json({
            success: true,
            count: expenses.length,
            expenses
        });
    } catch (error) {
        console.error('Get recurring expenses error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching recurring expenses',
            error: error.message
        });
    }
};

module.exports = {
    createExpense,
    getExpenses,
    getExpense,
    updateExpense,
    deleteExpense,
    getExpensesByCategory,
    getRecurringExpenses
};
