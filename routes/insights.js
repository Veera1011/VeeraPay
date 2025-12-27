const express = require('express');
const router = express.Router();
const {
    getPersonalizedRecommendations,
    getSpendingPatterns,
    getBudgetOptimization
} = require('../controllers/insightsController');
const { protect } = require('../middleware/auth');

// All routes are protected
router.use(protect);

router.get('/recommendations', getPersonalizedRecommendations);
router.get('/patterns', getSpendingPatterns);
router.get('/optimize-budget', getBudgetOptimization);

module.exports = router;
