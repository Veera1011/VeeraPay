const Budget = require('../models/Budget');
const Expense = require('../models/Expense');

/**
 * Create or update budget
 * POST /api/budgets
 */
const createBudget = async (req, res) => {
    try {
        const { category, limit, period, alertThreshold, alertEnabled } = req.body;

        if (!category || !limit) {
            return res.status(400).json({
                success: false,
                message: 'Please provide category and limit'
            });
        }

        // Check if budget already exists for this category
        let budget = await Budget.findOne({
            user: req.user._id,
            category
        });

        if (budget) {
            // Update existing budget
            budget.limit = limit;
            if (period) budget.period = period;
            if (alertThreshold !== undefined) budget.alertThreshold = alertThreshold;
            if (alertEnabled !== undefined) budget.alertEnabled = alertEnabled;
            await budget.save();

            return res.status(200).json({
                success: true,
                message: 'Budget updated successfully',
                budget
            });
        }

        // Create new budget
        budget = await Budget.create({
            user: req.user._id,
            category,
            limit,
            period: period || 'Monthly',
            alertThreshold: alertThreshold || 80,
            alertEnabled: alertEnabled !== undefined ? alertEnabled : true
        });

        res.status(201).json({
            success: true,
            message: 'Budget created successfully',
            budget
        });
    } catch (error) {
        console.error('Create budget error:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating budget',
            error: error.message
        });
    }
};

/**
 * Get all budgets with spending status
 * GET /api/budgets
 */
const getBudgets = async (req, res) => {
    try {
        const budgets = await Budget.find({ user: req.user._id });

        // Calculate spending for each budget
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const startOfYear = new Date(now.getFullYear(), 0, 1);

        const budgetsWithSpending = await Promise.all(
            budgets.map(async (budget) => {
                const startDate = budget.period === 'Monthly' ? startOfMonth : startOfYear;

                const expenses = await Expense.find({
                    user: req.user._id,
                    category: budget.category,
                    date: { $gte: startDate }
                });

                const spent = expenses.reduce((sum, exp) => sum + exp.amount, 0);
                const remaining = budget.limit - spent;
                const percentageUsed = (spent / budget.limit) * 100;

                return {
                    ...budget.toObject(),
                    spent,
                    remaining,
                    percentageUsed: Math.round(percentageUsed),
                    isOverBudget: spent > budget.limit,
                    shouldAlert: budget.alertEnabled && percentageUsed >= budget.alertThreshold
                };
            })
        );

        res.status(200).json({
            success: true,
            count: budgetsWithSpending.length,
            budgets: budgetsWithSpending
        });
    } catch (error) {
        console.error('Get budgets error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching budgets',
            error: error.message
        });
    }
};

/**
 * Delete budget
 * DELETE /api/budgets/:id
 */
const deleteBudget = async (req, res) => {
    try {
        const budget = await Budget.findOneAndDelete({
            _id: req.params.id,
            user: req.user._id
        });

        if (!budget) {
            return res.status(404).json({
                success: false,
                message: 'Budget not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Budget deleted successfully'
        });
    } catch (error) {
        console.error('Delete budget error:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting budget',
            error: error.message
        });
    }
};

/**
 * Get budget alerts
 * GET /api/budgets/alerts
 */
const getBudgetAlerts = async (req, res) => {
    try {
        const budgets = await Budget.find({
            user: req.user._id,
            alertEnabled: true
        });

        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const startOfYear = new Date(now.getFullYear(), 0, 1);

        const alerts = [];

        for (const budget of budgets) {
            const startDate = budget.period === 'Monthly' ? startOfMonth : startOfYear;

            const expenses = await Expense.find({
                user: req.user._id,
                category: budget.category,
                date: { $gte: startDate }
            });

            const spent = expenses.reduce((sum, exp) => sum + exp.amount, 0);
            const percentageUsed = (spent / budget.limit) * 100;

            if (percentageUsed >= budget.alertThreshold) {
                alerts.push({
                    category: budget.category,
                    limit: budget.limit,
                    spent,
                    percentageUsed: Math.round(percentageUsed),
                    threshold: budget.alertThreshold,
                    isOverBudget: spent > budget.limit,
                    message: spent > budget.limit
                        ? `You've exceeded your ${budget.category} budget by ₹${(spent - budget.limit).toFixed(2)}`
                        : `You've used ${Math.round(percentageUsed)}% of your ${budget.category} budget`
                });
            }
        }

        res.status(200).json({
            success: true,
            count: alerts.length,
            alerts
        });
    } catch (error) {
        console.error('Get budget alerts error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching budget alerts',
            error: error.message
        });
    }
};

module.exports = {
    createBudget,
    getBudgets,
    deleteBudget,
    getBudgetAlerts
};
