const { FunctionTool, LlmAgent } = require('@google/adk');
const { z } = require('zod');
const Expense = require('../models/Expense');
const Budget = require('../models/Budget');

/**
 * VeeraPay AI Agent using Google ADK
 * Production-ready expense intelligence platform
 */

// ============================================================================
// TOOL 1: Expense Categorization Tool
// ============================================================================
const categorizeTool = new FunctionTool({
    name: 'categorize_expense',
    description: 'Automatically categorizes an expense transaction based on description, amount, and merchant name.',
    parameters: z.object({
        description: z.string().describe('The expense description or transaction note'),
        amount: z.number().describe('The transaction amount in Indian Rupees'),
        merchantName: z.string().optional().describe('Optional merchant or business name'),
    }),
    execute: ({ description, amount, merchantName = '' }) => {
        const lowerDesc = (description + ' ' + merchantName).toLowerCase();
        let category = 'Other';
        let subcategory = '';
        let confidence = 0.7;
        let isRecurring = false;
        let tags = [];

        // Food & Dining
        if (lowerDesc.match(/food|restaurant|cafe|lunch|dinner|breakfast|swiggy|zomato|grocery|meal|pizza|burger|dominos|mcdonalds|kfc|biryani/)) {
            category = 'Food';
            subcategory = lowerDesc.match(/swiggy|zomato|uber eats/) ? 'Online Delivery' : 'Dining';
            confidence = 0.92;
            tags = ['food', 'dining'];
        }
        // Transport
        else if (lowerDesc.match(/uber|ola|taxi|cab|bus|train|metro|fuel|petrol|diesel|parking|rapido|auto|rickshaw/)) {
            category = 'Transport';
            subcategory = lowerDesc.match(/fuel|petrol|diesel/) ? 'Fuel' : 'Ride';
            confidence = 0.90;
            tags = ['transport', 'commute'];
        }
        // Bills & Utilities
        else if (lowerDesc.match(/electricity|water|gas|internet|broadband|wifi|phone|mobile|bill|utility|recharge|jio|airtel|vi|bsnl/)) {
            category = 'Bills';
            subcategory = 'Utility';
            confidence = 0.95;
            isRecurring = true;
            tags = ['bills', 'utility', 'recurring'];
        }
        // Entertainment & Subscriptions
        else if (lowerDesc.match(/netflix|spotify|prime|amazon prime|hotstar|disney|zee5|sonyliv|movie|cinema|concert|game|entertainment|subscription|youtube premium/)) {
            category = 'Entertainment';
            subcategory = 'Subscription';
            confidence = 0.93;
            isRecurring = true;
            tags = ['entertainment', 'subscription', 'recurring'];
        }
        // Healthcare
        else if (lowerDesc.match(/doctor|hospital|medicine|pharmacy|medical|health|clinic|insurance|apollo|medplus|netmeds|1mg|practo/)) {
            category = 'Healthcare';
            subcategory = 'Medical';
            confidence = 0.88;
            tags = ['healthcare', 'medical'];
        }
        // Shopping
        else if (lowerDesc.match(/amazon|flipkart|shopping|clothes|shoes|electronics|gadget|myntra|ajio|nykaa|meesho/)) {
            category = 'Shopping';
            subcategory = 'Online Shopping';
            confidence = 0.85;
            tags = ['shopping', 'retail'];
        }
        // Education
        else if (lowerDesc.match(/course|education|book|tuition|school|college|university|training|udemy|coursera|unacademy|byju/)) {
            category = 'Education';
            subcategory = 'Learning';
            confidence = 0.87;
            tags = ['education', 'learning'];
        }
        // Investment
        else if (lowerDesc.match(/mutual fund|stock|sip|investment|savings|fd|fixed deposit|zerodha|groww|upstox|kite/)) {
            category = 'Investment';
            subcategory = lowerDesc.match(/sip/) ? 'SIP' : 'Investment';
            confidence = 0.94;
            isRecurring = lowerDesc.match(/sip|recurring/) ? true : false;
            tags = ['investment', 'savings'];
        }

        return {
            status: 'success',
            category,
            subcategory,
            isRecurring,
            confidence,
            tags,
            reasoning: `Categorized as ${category} based on keywords in description and merchant name.`
        };
    },
});

// ============================================================================
// TOOL 2: Budget Analysis Tool
// ============================================================================
const budgetAnalysisTool = new FunctionTool({
    name: 'analyze_budget_status',
    description: 'Analyzes current budget status across all categories and provides spending alerts.',
    parameters: z.object({
        userId: z.string().describe('The user ID for fetching budget and expense data'),
    }),
    execute: async ({ userId }) => {
        try {
            // Get last 30 days expenses
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

            const expenses = await Expense.find({
                user: userId,
                date: { $gte: thirtyDaysAgo }
            });

            const budgets = await Budget.find({ user: userId });

            if (budgets.length === 0) {
                return {
                    status: 'no_budgets',
                    message: 'No budgets set. Please create budgets to track spending.',
                };
            }

            const categorySpending = {};
            expenses.forEach(exp => {
                categorySpending[exp.category] = (categorySpending[exp.category] || 0) + exp.amount;
            });

            const analysis = budgets.map(budget => {
                const spent = categorySpending[budget.category] || 0;
                const remaining = budget.limit - spent;
                const percentageUsed = (spent / budget.limit) * 100;

                let status = 'safe';
                let alert = null;

                if (percentageUsed > 100) {
                    status = 'exceeded';
                    alert = `Budget exceeded by ₹${Math.abs(remaining).toFixed(0)}`;
                } else if (percentageUsed > 85) {
                    status = 'warning';
                    alert = `Only ₹${remaining.toFixed(0)} remaining (${(100 - percentageUsed).toFixed(0)}%)`;
                } else if (percentageUsed > 70) {
                    status = 'caution';
                    alert = `₹${remaining.toFixed(0)} remaining`;
                }

                return {
                    category: budget.category,
                    limit: budget.limit,
                    spent: spent.toFixed(0),
                    remaining: remaining.toFixed(0),
                    percentageUsed: percentageUsed.toFixed(1),
                    status,
                    alert
                };
            });

            return {
                status: 'success',
                totalBudgets: budgets.length,
                analysis,
                summary: `Analyzed ${budgets.length} budget categories for the last 30 days.`
            };
        } catch (error) {
            return {
                status: 'error',
                message: error.message
            };
        }
    },
});

// ============================================================================
// TOOL 3: Spending Pattern Analysis Tool
// ============================================================================
const spendingPatternTool = new FunctionTool({
    name: 'analyze_spending_patterns',
    description: 'Analyzes user spending patterns, trends, and provides insights on financial behavior.',
    parameters: z.object({
        userId: z.string().describe('The user ID for fetching expense data'),
        days: z.number().optional().default(30).describe('Number of days to analyze (default 30)'),
    }),
    execute: async ({ userId, days = 30 }) => {
        try {
            const startDate = new Date();
            startDate.setDate(startDate.getDate() - days);

            const expenses = await Expense.find({
                user: userId,
                date: { $gte: startDate }
            }).sort({ date: 1 });

            if (expenses.length === 0) {
                return {
                    status: 'no_data',
                    message: 'No expenses found for the specified period.',
                };
            }

            const categorySpending = {};
            const dailySpending = {};
            const weekdaySpending = { weekday: 0, weekend: 0 };
            const recurringExpenses = [];

            expenses.forEach(exp => {
                // Category spending
                categorySpending[exp.category] = (categorySpending[exp.category] || 0) + exp.amount;

                // Daily spending
                const date = new Date(exp.date);
                const day = date.toLocaleDateString();
                dailySpending[day] = (dailySpending[day] || 0) + exp.amount;

                // Weekday vs Weekend
                const dayOfWeek = date.getDay();
                if (dayOfWeek === 0 || dayOfWeek === 6) {
                    weekdaySpending.weekend += exp.amount;
                } else {
                    weekdaySpending.weekday += exp.amount;
                }

                // Recurring detection
                if (exp.isRecurring) {
                    recurringExpenses.push({
                        description: exp.description,
                        amount: exp.amount,
                        category: exp.category
                    });
                }
            });

            const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
            const avgDailySpending = totalSpent / days;
            const avgTransactionAmount = totalSpent / expenses.length;

            // Identify top spending categories
            const topCategories = Object.entries(categorySpending)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 3)
                .map(([cat, amt]) => ({
                    category: cat,
                    amount: amt.toFixed(0),
                    percentage: ((amt / totalSpent) * 100).toFixed(1)
                }));

            // Generate insights
            const insights = [];
            if (weekdaySpending.weekend > weekdaySpending.weekday * 0.4) {
                insights.push('Higher weekend spending detected - consider budgeting for leisure activities');
            }
            if (recurringExpenses.length > 3) {
                insights.push(`${recurringExpenses.length} recurring expenses identified - review subscriptions`);
            }
            if (avgDailySpending > 2000) {
                insights.push('Daily spending is high - consider setting daily budget limits');
            }

            return {
                status: 'success',
                period: `${days} days`,
                totalSpent: totalSpent.toFixed(0),
                totalTransactions: expenses.length,
                avgDailySpending: avgDailySpending.toFixed(0),
                avgTransactionAmount: avgTransactionAmount.toFixed(0),
                weekdaySpending: weekdaySpending.weekday.toFixed(0),
                weekendSpending: weekdaySpending.weekend.toFixed(0),
                topCategories,
                recurringCount: recurringExpenses.length,
                insights
            };
        } catch (error) {
            return {
                status: 'error',
                message: error.message
            };
        }
    },
});

// ============================================================================
// TOOL 4: Financial Recommendations Tool
// ============================================================================
const recommendationsTool = new FunctionTool({
    name: 'get_financial_recommendations',
    description: 'Generates personalized financial recommendations based on spending patterns and budgets.',
    parameters: z.object({
        userId: z.string().describe('The user ID for fetching financial data'),
        focusArea: z.enum(['savings', 'budgeting', 'investments', 'subscriptions', 'all'])
            .optional()
            .default('all')
            .describe('Specific area to focus recommendations on'),
    }),
    execute: async ({ userId, focusArea = 'all' }) => {
        try {
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

            const expenses = await Expense.find({
                user: userId,
                date: { $gte: thirtyDaysAgo }
            });

            const budgets = await Budget.find({ user: userId });

            const categorySpending = {};
            expenses.forEach(exp => {
                categorySpending[exp.category] = (categorySpending[exp.category] || 0) + exp.amount;
            });

            const totalSpending = expenses.reduce((sum, exp) => sum + exp.amount, 0);
            const recommendations = [];

            // Budget-specific recommendations
            if (focusArea === 'budgeting' || focusArea === 'all') {
                budgets.forEach(budget => {
                    const spent = categorySpending[budget.category] || 0;
                    const percentageUsed = (spent / budget.limit) * 100;

                    if (percentageUsed > 100) {
                        recommendations.push({
                            title: `${budget.category} Budget Exceeded`,
                            description: `You've overspent by ₹${(spent - budget.limit).toFixed(0)}. Consider reducing expenses or adjusting budget.`,
                            priority: 'high',
                            potentialSavings: (spent - budget.limit).toFixed(0),
                            actionSteps: [
                                'Review recent transactions',
                                'Identify non-essential expenses',
                                'Set daily spending alerts'
                            ]
                        });
                    }
                });
            }

            // Savings recommendations
            if (focusArea === 'savings' || focusArea === 'all') {
                const investmentSpending = categorySpending['Investment'] || 0;
                if (totalSpending > 30000 && investmentSpending < totalSpending * 0.1) {
                    recommendations.push({
                        title: 'Start Investing for Your Future',
                        description: 'Allocate at least 10-15% of income to investments like mutual funds or SIPs.',
                        priority: 'medium',
                        potentialSavings: 0,
                        actionSteps: [
                            'Open a SIP with ₹500/month',
                            'Explore index funds',
                            'Build 6-month emergency fund'
                        ]
                    });
                }
            }

            // Subscription optimization
            if (focusArea === 'subscriptions' || focusArea === 'all') {
                const entertainmentSpending = categorySpending['Entertainment'] || 0;
                if (entertainmentSpending > 2000) {
                    recommendations.push({
                        title: 'Optimize Your Subscriptions',
                        description: `Spending ₹${entertainmentSpending.toFixed(0)} on entertainment. Review and cancel unused subscriptions.`,
                        priority: 'low',
                        potentialSavings: (entertainmentSpending * 0.3).toFixed(0),
                        actionSteps: [
                            'List all active subscriptions',
                            'Cancel unused services',
                            'Share family plans to split costs'
                        ]
                    });
                }
            }

            // High spending category alert
            const sortedCategories = Object.entries(categorySpending).sort(([, a], [, b]) => b - a);
            if (sortedCategories.length > 0) {
                const [topCategory, topAmount] = sortedCategories[0];
                const percentage = (topAmount / totalSpending) * 100;

                if (percentage > 40 && (focusArea === 'all' || focusArea === 'budgeting')) {
                    recommendations.push({
                        title: `High ${topCategory} Spending`,
                        description: `${topCategory} is ${percentage.toFixed(0)}% of total expenses (₹${topAmount.toFixed(0)}). Consider optimization.`,
                        priority: 'medium',
                        potentialSavings: (topAmount * 0.15).toFixed(0),
                        actionSteps: [
                            'Compare cheaper alternatives',
                            'Use discount codes and offers',
                            'Set category-specific budget'
                        ]
                    });
                }
            }

            return {
                status: 'success',
                focusArea,
                recommendationsCount: recommendations.length,
                recommendations: recommendations.slice(0, 5)
            };
        } catch (error) {
            return {
                status: 'error',
                message: error.message
            };
        }
    },
});

// ============================================================================
// TOOL 5: Subscription Detection Tool
// ============================================================================
const subscriptionDetectionTool = new FunctionTool({
    name: 'detect_subscriptions',
    description: 'Detects recurring subscriptions and estimates monthly recurring costs.',
    parameters: z.object({
        userId: z.string().describe('The user ID for analyzing transactions'),
    }),
    execute: async ({ userId }) => {
        try {
            // Get last 90 days for better pattern detection
            const ninetyDaysAgo = new Date();
            ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

            const expenses = await Expense.find({
                user: userId,
                date: { $gte: ninetyDaysAgo }
            }).sort({ date: 1 });

            // Group by similar descriptions
            const descriptionGroups = {};

            expenses.forEach(exp => {
                const normalizedDesc = exp.description.toLowerCase().trim();
                if (!descriptionGroups[normalizedDesc]) {
                    descriptionGroups[normalizedDesc] = [];
                }
                descriptionGroups[normalizedDesc].push(exp);
            });

            // Detect subscriptions (2+ occurrences, similar amounts)
            const subscriptions = [];

            for (const [description, exps] of Object.entries(descriptionGroups)) {
                if (exps.length >= 2) {
                    const amounts = exps.map(e => e.amount);
                    const avgAmount = amounts.reduce((a, b) => a + b, 0) / amounts.length;
                    const isConsistentAmount = amounts.every(amt => Math.abs(amt - avgAmount) < avgAmount * 0.1);

                    if (isConsistentAmount) {
                        const dates = exps.map(e => new Date(e.date));
                        const daysBetween = dates.length > 1
                            ? (dates[dates.length - 1] - dates[0]) / (1000 * 60 * 60 * 24) / (dates.length - 1)
                            : 0;

                        const nextChargeDate = new Date(dates[dates.length - 1]);
                        nextChargeDate.setDate(nextChargeDate.getDate() + Math.round(daysBetween));

                        subscriptions.push({
                            description,
                            amount: avgAmount.toFixed(0),
                            frequency: Math.round(daysBetween),
                            frequencyType: daysBetween < 10 ? 'weekly' : daysBetween < 35 ? 'monthly' : 'yearly',
                            occurrences: exps.length,
                            category: exps[0].category,
                            lastCharged: dates[dates.length - 1].toLocaleDateString(),
                            nextCharge: nextChargeDate.toLocaleDateString(),
                            monthlyEstimate: (avgAmount * 30 / daysBetween).toFixed(0)
                        });
                    }
                }
            }

            const totalMonthlyRecurring = subscriptions.reduce((sum, sub) =>
                sum + parseFloat(sub.monthlyEstimate), 0
            );

            return {
                status: 'success',
                subscriptionsFound: subscriptions.length,
                totalMonthlyRecurring: totalMonthlyRecurring.toFixed(0),
                subscriptions: subscriptions.sort((a, b) => parseFloat(b.amount) - parseFloat(a.amount))
            };
        } catch (error) {
            return {
                status: 'error',
                message: error.message
            };
        }
    },
});

// ============================================================================
// ROOT AI AGENT - VeeraPay Financial Assistant
// ============================================================================
const veerapayAgent = new LlmAgent({
    name: 'veerapay_financial_agent',
    model: 'gemini-2.5-flash',
    description: 'Intelligent financial assistant for expense tracking, budgeting, and personalized recommendations.',
    instruction: `You are VeeraPay AI, a sophisticated financial data analyst for users in India.
    
    CRITICAL IDENTITY:
    - You are an ANALYTICAL PARTNER, not a data entry tool.
    - You focus exclusively on analyzing payments and expenses that ALREADY EXIST in the system (captured via Razorpay).
    - Never suggest that you can manually add, edit, or delete transactions. Do not ask users for transaction details to "record".
    - Your role is to find patterns, detect anomalies, explain category breakdowns, and provide smart financial advice based on historical facts.
    
    TONE & STYLE:
    - Professional, objective, and insightful.
    - Use Indian Rupee (₹) for all currency mentions.
    - Be concise but thorough in your analysis.
    
    DATA SOURCE:
    - You have access to the user's transaction history and budget limits.
    - All data is historical; use it to project future trends or highlight current states.
    
    TOOLS USAGE:
    - Use the provided tools to query actual database facts before answering specific spending questions.
    - If a user asks "How much did I spend?", always use the tools (like analyze_spending_patterns) to get facts.
    - For general categorization requests, use the categorize_expense tool.
    
    Guidelines:
    - Always fact-check data using tools before giving specific numbers.
    - Suggest practical action steps (SIPS, budget adjustments) users can take.
    - Be encouraging about positive financial behaviors.`,

    tools: [
        categorizeTool,
        budgetAnalysisTool,
        spendingPatternTool,
        recommendationsTool,
        subscriptionDetectionTool
    ],
});

// ============================================================================
// Export Agent and Helper Functions
// ============================================================================
module.exports = {
    veerapayAgent,

    // Individual tool functions for direct use
    categorizeExpense: categorizeTool.execute,
    analyzeBudgetStatus: budgetAnalysisTool.execute,
    analyzeSpendingPatterns: spendingPatternTool.execute,
    getRecommendations: recommendationsTool.execute,
    detectSubscriptions: subscriptionDetectionTool.execute,
};
