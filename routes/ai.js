const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { veerapayAgent, categorizeExpense } = require('../services/veerapayAgent');
const { Runner } = require('@google/adk');

/**
 * AI Routes for VeeraPay Agent
 */

/**
 * POST /api/ai/chat
 * Conversational AI interface
 */
router.post('/chat', protect, async (req, res) => {
    try {
        const { message } = req.body;

        if (!message) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a message'
            });
        }

        // Initialize runner for the agent
        const runner = new Runner(veerapayAgent);

        // Run the agent with user message and context
        const result = await runner.run({
            userMessage: message,
            context: {
                userId: req.user._id.toString()
            }
        });

        res.status(200).json({
            success: true,
            response: result.output,
            agent: 'VeeraPay AI'
        });
    } catch (error) {
        console.error('AI chat error:', error);
        res.status(500).json({
            success: false,
            message: 'Error processing AI request',
            error: error.message
        });
    }
});

/**
 * POST /api/ai/categorize
 * Direct expense categorization
 */
router.post('/categorize', protect, async (req, res) => {
    try {
        const { description, amount, merchantName } = req.body;

        if (!description || !amount) {
            return res.status(400).json({
                success: false,
                message: 'Please provide description and amount'
            });
        }

        const result = categorizeExpense({ description, amount, merchantName });

        res.status(200).json({
            success: true,
            ...result
        });
    } catch (error) {
        console.error('Categorization error:', error);
        res.status(500).json({
            success: false,
            message: 'Error categorizing expense',
            error: error.message
        });
    }
});

/**
 * GET /api/ai/recommendations
 * Get financial recommendations
 */
router.get('/recommendations', protect, async (req, res) => {
    try {
        const { focus } = req.query;

        const message = focus
            ? `Give me ${focus} recommendations`
            : 'Give me financial recommendations';

        const runner = new Runner(veerapayAgent);
        const result = await runner.run({
            userMessage: message,
            context: {
                userId: req.user._id.toString()
            }
        });

        res.status(200).json({
            success: true,
            recommendations: result.output
        });
    } catch (error) {
        console.error('Recommendations error:', error);
        res.status(500).json({
            success: false,
            message: 'Error getting recommendations',
            error: error.message
        });
    }
});

/**
 * GET /api/ai/subscriptions
 * Detect subscriptions
 */
router.get('/subscriptions', protect, async (req, res) => {
    try {
        const runner = new Runner(veerapayAgent);
        const result = await runner.run({
            userMessage: 'What subscriptions am I paying for?',
            context: {
                userId: req.user._id.toString()
            }
        });

        res.status(200).json({
            success: true,
            subscriptions: result.output
        });
    } catch (error) {
        console.error('Subscription detection error:', error);
        res.status(500).json({
            success: false,
            message: 'Error detecting subscriptions',
            error: error.message
        });
    }
});

/**
 * GET /api/ai/patterns
 * Analyze spending patterns
 */
router.get('/patterns', protect, async (req, res) => {
    try {
        const { days } = req.query;

        const message = days
            ? `Analyze my spending patterns for the last ${days} days`
            : 'Analyze my spending patterns';

        const runner = new Runner(veerapayAgent);
        const result = await runner.run({
            userMessage: message,
            context: {
                userId: req.user._id.toString()
            }
        });

        res.status(200).json({
            success: true,
            patterns: result.output
        });
    } catch (error) {
        console.error('Pattern analysis error:', error);
        res.status(500).json({
            success: false,
            message: 'Error analyzing patterns',
            error: error.message
        });
    }
});

module.exports = router;
