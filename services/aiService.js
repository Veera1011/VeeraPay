const { GoogleGenerativeAI } = require('@google/generative-ai');

// Initialize Google AI with the updated model
const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

/**
 * VeeraPay AI Service - Simplified and Working
 * Using Google Generative AI for expense intelligence
 */

/**
 * Categorize expense using AI
 * @param {string} description - Expense description
 * @param {number} amount - Expense amount
 * @returns {Promise<object>} { category, isRecurring, confidence }
 */
const categorizeExpense = async (description, amount) => {
    try {
        // Simple keyword-based categorization for reliability
        const lowerDesc = description.toLowerCase();
        let category = 'Other';
        let confidence = 0.7;
        let isRecurring = false;

        // Food
        if (lowerDesc.match(/food|restaurant|cafe|lunch|dinner|breakfast|swiggy|zomato|grocery|meal|pizza|burger/)) {
            category = 'Food';
            confidence = 0.9;
        }
        // Transport
        else if (lowerDesc.match(/uber|ola|taxi|cab|bus|train|metro|fuel|petrol|diesel|parking|rapido/)) {
            category = 'Transport';
            confidence = 0.9;
        }
        // Bills & Utilities
        else if (lowerDesc.match(/electricity|water|gas|internet|broadband|wifi|phone|mobile|bill|utility|recharge/)) {
            category = 'Bills';
            confidence = 0.95;
            isRecurring = true;
        }
        // Entertainment & Subscriptions
        else if (lowerDesc.match(/netflix|spotify|prime|hotstar|disney|movie|cinema|concert|game|entertainment|subscription|youtube/)) {
            category = 'Entertainment';
            confidence = 0.9;
            if (lowerDesc.match(/netflix|spotify|prime|hotstar|subscription|youtube premium/)) {
                isRecurring = true;
            }
        }
        // Healthcare
        else if (lowerDesc.match(/doctor|hospital|medicine|pharmacy|medical|health|clinic|insurance|apollo|medplus/)) {
            category = 'Healthcare';
            confidence = 0.9;
        }
        // Shopping
        else if (lowerDesc.match(/amazon|flipkart|shopping|clothes|shoes|electronics|gadget|myntra|ajio/)) {
            category = 'Shopping';
            confidence = 0.85;
        }
        // Education
        else if (lowerDesc.match(/course|book|education|tuition|school|college|university|training|udemy|coursera/)) {
            category = 'Education';
            confidence = 0.9;
        }
        // Investment
        else if (lowerDesc.match(/mutual fund|stock|sip|investment|savings|fd|deposit|zerodha|groww/)) {
            category = 'Investment';
            confidence = 0.95;
            isRecurring = lowerDesc.match(/sip|recurring/) ? true : false;
        }

        return {
            category,
            isRecurring,
            confidence
        };
    } catch (error) {
        console.error('AI categorization error:', error);
        return {
            category: 'Other',
            isRecurring: false,
            confidence: 0
        };
    }
};

/**
 * Get personalized financial recommendations
 * @param {Array} expenses - User's expenses
 * @param {Array} budgets - User's budgets
 * @returns {Promise<Array>} Recommendations
 */
const getRecommendations = async (expenses, budgets) => {
    try {
        const categorySpending = {};
        expenses.forEach(exp => {
            categorySpending[exp.category] = (categorySpending[exp.category] || 0) + exp.amount;
        });

        const totalSpending = expenses.reduce((sum, exp) => sum + exp.amount, 0);
        const recommendations = [];

        // Budget-based recommendations
        budgets.forEach(budget => {
            const spent = categorySpending[budget.category] || 0;
            const percentageUsed = (spent / budget.limit) * 100;

            if (percentageUsed > 100) {
                recommendations.push({
                    title: `${budget.category} Budget Exceeded`,
                    description: `You've spent ₹${spent.toFixed(0)} against a budget of ₹${budget.limit}. Consider reducing ${budget.category.toLowerCase()} expenses or increasing your budget.`,
                    priority: 'high',
                    potentialSavings: spent - budget.limit
                });
            } else if (percentageUsed > 80) {
                recommendations.push({
                    title: `${budget.category} Budget Alert`,
                    description: `You've used ${percentageUsed.toFixed(0)}% of your ${budget.category} budget. Be mindful of your spending in this category.`,
                    priority: 'medium',
                    potentialSavings: 0
                });
            }
        });

        // Category analysis
        const sortedCategories = Object.entries(categorySpending)
            .sort(([, a], [, b]) => b - a);

        if (sortedCategories.length > 0) {
            const [topCategory, topAmount] = sortedCategories[0];
            const percentage = (topAmount / totalSpending) * 100;

            if (percentage > 40) {
                recommendations.push({
                    title: `High ${topCategory} Spending`,
                    description: `${topCategory} accounts for ${percentage.toFixed(0)}% of your total spending (₹${topAmount.toFixed(0)}). Consider ways to optimize this category.`,
                    priority: 'medium',
                    potentialSavings: Math.round(topAmount * 0.15)
                });
            }
        }

        // Investment recommendation
        const investmentSpending = categorySpending['Investment'] || 0;
        if (totalSpending > 30000 && investmentSpending < totalSpending * 0.1) {
            recommendations.push({
                title: 'Start Investing for Future',
                description: 'With your current spending level, consider setting aside at least 10-15% of your income for investments like mutual funds or SIPs.',
                priority: 'low',
                potentialSavings: 0
            });
        }

        // Subscription optimization
        const entertainmentSpending = categorySpending['Entertainment'] || 0;
        if (entertainmentSpending > 2000) {
            recommendations.push({
                title: 'Review Subscriptions',
                description: `You're spending ₹${entertainmentSpending.toFixed(0)} on entertainment. Review your subscriptions and cancel unused ones.`,
                priority: 'low',
                potentialSavings: Math.round(entertainmentSpending * 0.3)
            });
        }

        return recommendations.slice(0, 5); // Return top 5 recommendations
    } catch (error) {
        console.error('AI recommendations error:', error);
        return [];
    }
};

/**
 * Analyze spending patterns
 * @param {Array} expenses - User's expenses
 * @returns {Promise<object>} Pattern analysis
 */
const analyzeSpendingPatterns = async (expenses) => {
    try {
        const categorySpending = {};
        const dailySpending = {};

        expenses.forEach(exp => {
            categorySpending[exp.category] = (categorySpending[exp.category] || 0) + exp.amount;
            const day = new Date(exp.date).toLocaleDateString();
            dailySpending[day] = (dailySpending[day] || 0) + exp.amount;
        });

        const trends = [];
        const concerns = [];
        const positives = [];

        // Calculate metrics
        const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
        const avgTransaction = totalSpent / expenses.length;

        trends.push(`Average transaction: ₹${avgTransaction.toFixed(0)}`);
        trends.push(`Total transactions: ${expenses.length}`);
        trends.push(`Total spent: ₹${totalSpent.toFixed(0)}`);

        // Identify concerns
        const highSpendingCategories = Object.entries(categorySpending)
            .filter(([, amount]) => amount > totalSpent * 0.35)
            .map(([cat]) => cat);

        if (highSpendingCategories.length > 0) {
            concerns.push(`High concentration in ${highSpendingCategories.join(', ')} (>35% of total)`);
        }

        // Identify positives
        const investmentSpending = categorySpending['Investment'] || 0;
        if (investmentSpending > 0) {
            positives.push(`Great job investing ₹${investmentSpending.toFixed(0)}!`);
        }

        const healthcareSpending = categorySpending['Healthcare'] || 0;
        if (healthcareSpending > 0) {
            positives.push(`Good to see healthcare spending of ₹${healthcareSpending.toFixed(0)}`);
        }

        const insights = `You've made ${expenses.length} transactions totaling ₹${totalSpent.toFixed(0)}. ${concerns.length > 0 ? 'Consider balancing your spending across categories.' : 'Your spending looks well-balanced across categories.'
            }`;

        return {
            trends,
            concerns,
            positives,
            insights
        };
    } catch (error) {
        console.error('AI pattern analysis error:', error);
        return {
            trends: [],
            concerns: [],
            positives: [],
            insights: 'Error analyzing patterns'
        };
    }
};

/**
 * Get budget optimization suggestions
 * @param {Array} budgets - User's budgets
 * @param {Array} expenses - User's expenses
 * @returns {Promise<Array>} Optimization suggestions
 */
const optimizeBudget = async (budgets, expenses) => {
    try {
        const categorySpending = {};
        expenses.forEach(exp => {
            categorySpending[exp.category] = (categorySpending[exp.category] || 0) + exp.amount;
        });

        const suggestions = [];

        budgets.forEach(budget => {
            const spent = categorySpending[budget.category] || 0;
            const percentageUsed = (spent / budget.limit) * 100;

            if (percentageUsed < 50) {
                suggestions.push({
                    category: budget.category,
                    currentLimit: budget.limit,
                    suggestedLimit: Math.round(spent * 1.2),
                    reason: `You're only using ${percentageUsed.toFixed(0)}% of your budget. Consider reducing it to ₹${Math.round(spent * 1.2)}.`
                });
            } else if (percentageUsed > 100) {
                suggestions.push({
                    category: budget.category,
                    currentLimit: budget.limit,
                    suggestedLimit: Math.round(spent * 1.1),
                    reason: `You've exceeded your budget by ${(percentageUsed - 100).toFixed(0)}%. Consider increasing it to ₹${Math.round(spent * 1.1)}.`
                });
            } else if (percentageUsed > 90) {
                suggestions.push({
                    category: budget.category,
                    currentLimit: budget.limit,
                    suggestedLimit: Math.round(budget.limit * 1.1),
                    reason: `You're using ${percentageUsed.toFixed(0)}% of your budget. Consider a small increase to ₹${Math.round(budget.limit * 1.1)} for buffer.`
                });
            }
        });

        return suggestions;
    } catch (error) {
        console.error('AI budget optimization error:', error);
        return [];
    }
};

module.exports = {
    categorizeExpense,
    getRecommendations,
    analyzeSpendingPatterns,
    optimizeBudget
};
