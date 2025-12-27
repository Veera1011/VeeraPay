const Expense = require('../models/Expense');
const Budget = require('../models/Budget');

/**
 * Get monthly analytics
 * GET /api/analytics/monthly
 */
const getMonthlyAnalytics = async (req, res) => {
    try {
        const { month, year } = req.query;

        const now = new Date();
        const targetMonth = month ? parseInt(month) - 1 : now.getMonth();
        const targetYear = year ? parseInt(year) : now.getFullYear();

        const startDate = new Date(targetYear, targetMonth, 1);
        const endDate = new Date(targetYear, targetMonth + 1, 0, 23, 59, 59);

        const expenses = await Expense.find({
            user: req.user._id,
            date: { $gte: startDate, $lte: endDate }
        });

        const totalSpending = expenses.reduce((sum, exp) => sum + exp.amount, 0);
        const transactionCount = expenses.length;
        const averageTransaction = transactionCount > 0 ? totalSpending / transactionCount : 0;

        // Category breakdown
        const categoryBreakdown = {};
        expenses.forEach(exp => {
            categoryBreakdown[exp.category] = (categoryBreakdown[exp.category] || 0) + exp.amount;
        });

        // Top expenses
        const topExpenses = expenses
            .sort((a, b) => b.amount - a.amount)
            .slice(0, 5);

        res.status(200).json({
            success: true,
            period: {
                month: targetMonth + 1,
                year: targetYear
            },
            summary: {
                totalSpending: Math.round(totalSpending * 100) / 100,
                transactionCount,
                averageTransaction: Math.round(averageTransaction * 100) / 100
            },
            categoryBreakdown,
            topExpenses
        });
    } catch (error) {
        console.error('Get monthly analytics error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching monthly analytics',
            error: error.message
        });
    }
};

/**
 * Get category breakdown
 * GET /api/analytics/category-breakdown
 */
const getCategoryBreakdown = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;

        const query = { user: req.user._id };

        if (startDate || endDate) {
            query.date = {};
            if (startDate) query.date.$gte = new Date(startDate);
            if (endDate) query.date.$lte = new Date(endDate);
        }

        const expenses = await Expense.find(query);

        const breakdown = {};
        const categoryCount = {};

        expenses.forEach(exp => {
            breakdown[exp.category] = (breakdown[exp.category] || 0) + exp.amount;
            categoryCount[exp.category] = (categoryCount[exp.category] || 0) + 1;
        });

        const categories = Object.keys(breakdown).map(category => ({
            category,
            total: Math.round(breakdown[category] * 100) / 100,
            count: categoryCount[category],
            average: Math.round((breakdown[category] / categoryCount[category]) * 100) / 100
        }));

        res.status(200).json({
            success: true,
            categories
        });
    } catch (error) {
        console.error('Get category breakdown error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching category breakdown',
            error: error.message
        });
    }
};

/**
 * Get spending trends (last 6 months)
 * GET /api/analytics/trends
 */
const getSpendingTrends = async (req, res) => {
    try {
        const now = new Date();
        const trends = [];

        for (let i = 5; i >= 0; i--) {
            const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const startDate = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
            const endDate = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0, 23, 59, 59);

            const expenses = await Expense.find({
                user: req.user._id,
                date: { $gte: startDate, $lte: endDate }
            });

            const total = expenses.reduce((sum, exp) => sum + exp.amount, 0);

            trends.push({
                month: monthDate.toLocaleString('default', { month: 'short' }),
                year: monthDate.getFullYear(),
                total: Math.round(total * 100) / 100,
                count: expenses.length
            });
        }

        res.status(200).json({
            success: true,
            trends
        });
    } catch (error) {
        console.error('Get spending trends error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching spending trends',
            error: error.message
        });
    }
};

/**
 * Get complete dashboard data
 * GET /api/analytics/dashboard
 */
const getDashboardData = async (req, res) => {
    try {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const startOfYear = new Date(now.getFullYear(), 0, 1);

        // Monthly expenses
        const monthlyExpenses = await Expense.find({
            user: req.user._id,
            date: { $gte: startOfMonth }
        });

        // Yearly expenses
        const yearlyExpenses = await Expense.find({
            user: req.user._id,
            date: { $gte: startOfYear }
        });

        // Budgets
        const budgets = await Budget.find({ user: req.user._id });

        // Calculate totals
        const monthlyTotal = monthlyExpenses.reduce((sum, exp) => sum + exp.amount, 0);
        const yearlyTotal = yearlyExpenses.reduce((sum, exp) => sum + exp.amount, 0);

        // Category breakdown
        const categoryBreakdown = {};
        monthlyExpenses.forEach(exp => {
            categoryBreakdown[exp.category] = (categoryBreakdown[exp.category] || 0) + exp.amount;
        });

        // Recent expenses
        const recentExpenses = await Expense.find({ user: req.user._id })
            .sort({ date: -1 })
            .limit(10);

        // Recurring expenses
        const recurringExpenses = await Expense.find({
            user: req.user._id,
            isRecurring: true
        }).sort({ date: -1 });

        res.status(200).json({
            success: true,
            dashboard: {
                monthly: {
                    total: Math.round(monthlyTotal * 100) / 100,
                    count: monthlyExpenses.length
                },
                yearly: {
                    total: Math.round(yearlyTotal * 100) / 100,
                    count: yearlyExpenses.length
                },
                categoryBreakdown,
                budgets: budgets.length,
                recentExpenses,
                recurringCount: recurringExpenses.length
            }
        });
    } catch (error) {
        console.error('Get dashboard data error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching dashboard data',
            error: error.message
        });
    }
};

module.exports = {
    getMonthlyAnalytics,
    getCategoryBreakdown,
    getSpendingTrends,
    getDashboardData
};
