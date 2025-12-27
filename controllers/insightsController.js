const {
    getRecommendations,
    analyzeSpendingPatterns,
    optimizeBudget
} = require('../services/aiService');
const Expense = require('../models/Expense');
const Budget = require('../models/Budget');

/**
 * Get personalized recommendations
 * GET /api/insights/recommendations
 */
const getPersonalizedRecommendations = async (req, res) => {
    try {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        const expenses = await Expense.find({
            user: req.user._id,
            date: { $gte: startOfMonth }
        });

        const budgets = await Budget.find({ user: req.user._id });

        const recommendations = await getRecommendations(expenses, budgets);

        res.status(200).json({
            success: true,
            recommendations
        });
    } catch (error) {
        console.error('Get recommendations error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching recommendations',
            error: error.message
        });
    }
};

/**
 * Get spending patterns
 * GET /api/insights/patterns
 */
const getSpendingPatterns = async (req, res) => {
    try {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        const expenses = await Expense.find({
            user: req.user._id,
            date: { $gte: startOfMonth }
        });

        const patterns = await analyzeSpendingPatterns(expenses);

        res.status(200).json({
            success: true,
            patterns
        });
    } catch (error) {
        console.error('Get spending patterns error:', error);
        res.status(500).json({
            success: false,
            message: 'Error analyzing spending patterns',
            error: error.message
        });
    }
};

/**
 * Get budget optimization suggestions
 * GET /api/insights/optimize-budget
 */
const getBudgetOptimization = async (req, res) => {
    try {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        const budgets = await Budget.find({ user: req.user._id });
        const expenses = await Expense.find({
            user: req.user._id,
            date: { $gte: startOfMonth }
        });

        const suggestions = await optimizeBudget(budgets, expenses);

        res.status(200).json({
            success: true,
            suggestions
        });
    } catch (error) {
        console.error('Get budget optimization error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching budget optimization',
            error: error.message
        });
    }
};

module.exports = {
    getPersonalizedRecommendations,
    getSpendingPatterns,
    getBudgetOptimization
};
