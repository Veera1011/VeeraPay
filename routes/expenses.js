const express = require('express');
const router = express.Router();
const {
    createExpense,
    getExpenses,
    getExpense,
    updateExpense,
    deleteExpense,
    getExpensesByCategory,
    getRecurringExpenses
} = require('../controllers/expenseController');
const { protect } = require('../middleware/auth');

// All routes are protected
router.use(protect);

router.route('/')
    .post(createExpense)
    .get(getExpenses);

router.route('/:id')
    .get(getExpense)
    .put(updateExpense)
    .delete(deleteExpense);

router.get('/category/:category', getExpensesByCategory);
router.get('/filter/recurring', getRecurringExpenses);

module.exports = router;
