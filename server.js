require('dotenv').config();
const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/database');
const securityMiddleware = require('./middleware/security');

const app = express();

// Connect to MongoDB
connectDB();

// Security middleware
app.use(securityMiddleware);

// Body parser middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Global user middleware for views
const User = require('./models/User');
const jwt = require('jsonwebtoken');

app.use(async (req, res, next) => {
    res.locals.user = null;
    res.locals.title = 'VeeraPay';

    const token = req.cookies.token;
    if (token) {
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const user = await User.findById(decoded.id);
            if (user) {
                res.locals.user = {
                    id: user._id,
                    name: user.name,
                    email: user.email
                };
            }
        } catch (err) {
            console.error('Template auth error:', err);
        }
    }
    next();
});

// CORS configuration
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true
}));

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layout');

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/expenses', require('./routes/expenses'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/budgets', require('./routes/budgets'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/insights', require('./routes/insights'));
app.use('/api/ai', require('./routes/ai')); // Google ADK AI Agent routes
app.use('/api/webhook', require('./routes/webhook'));

// View routes
app.get('/', (req, res) => {
    res.render('index', { title: 'VeeraPay Platform' });
});

app.get('/login', (req, res) => {
    res.render('auth/login', { title: 'Login' });
});

app.get('/register', (req, res) => {
    res.render('auth/register', { title: 'Register' });
});

app.get('/dashboard', (req, res) => {
    res.render('dashboard/index', { title: 'Dashboard' });
});

app.get('/expenses', (req, res) => {
    res.render('expenses/index', { title: 'Expenses' });
});

app.get('/budgets', (req, res) => {
    res.render('budgets/index', { title: 'Budgets' });
});

app.get('/payments', (req, res) => {
    res.render('payments/index', { title: 'Payments' });
});

app.get('/analytics', (req, res) => {
    res.render('analytics/index', { title: 'Analytics' });
});

app.get('/chat', (req, res) => {
    res.render('chat/index', { title: 'AI Chat' });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal Server Error',
        error: process.env.NODE_ENV === 'development' ? err : {}
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found'
    });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`💳 Razorpay Mode: ${process.env.RAZORPAY_KEY_ID?.startsWith('rzp_test') ? 'TEST' : 'LIVE'}`);
});

module.exports = app;
