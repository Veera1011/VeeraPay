const express = require('express');
const router = express.Router();
const {
    getMonthlyAnalytics,
    getCategoryBreakdown,
    getSpendingTrends,
    getDashboardData
} = require('../controllers/analyticsController');
const { protect } = require('../middleware/auth');

// All routes are protected
router.use(protect);

router.get('/monthly', getMonthlyAnalytics);
router.get('/category-breakdown', getCategoryBreakdown);
router.get('/trends', getSpendingTrends);
router.get('/dashboard', getDashboardData);

module.exports = router;
