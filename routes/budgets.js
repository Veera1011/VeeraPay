const express = require('express');
const router = express.Router();
const {
    createBudget,
    getBudgets,
    deleteBudget,
    getBudgetAlerts
} = require('../controllers/budgetController');
const { protect } = require('../middleware/auth');

// All routes are protected
router.use(protect);

router.route('/')
    .post(createBudget)
    .get(getBudgets);

router.delete('/:id', deleteBudget);
router.get('/alerts/list', getBudgetAlerts);

module.exports = router;
