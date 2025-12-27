# VeeraPay

A production-ready expense management platform with AI-powered insights, Razorpay payment integration, budget tracking, and comprehensive analytics.

## Features

- 🔐 **Secure Authentication** - JWT-based authentication with bcrypt password hashing
- 🤖 **AI-Powered Categorization** - Automatic expense categorization using Google Generative AI
- 💳 **Razorpay Integration** - Secure payment processing with webhook support (Test Mode)
- 📊 **Budget Tracking** - Set budgets and receive alerts when approaching limits
- 📈 **Analytics Dashboard** - Visual insights with Chart.js
- 🔄 **Recurring Detection** - Automatically identify subscription expenses
- 💡 **Smart Recommendations** - Personalized financial advice from AI
- 🔒 **Security** - HTTPS enforcement, data encryption, webhook signature verification

## Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: MongoDB with Mongoose
- **Frontend**: EJS templating, Vanilla JavaScript
- **AI**: Google Generative AI (Gemini)
- **Payments**: Razorpay (Test Mode)
- **Charts**: Chart.js
- **Authentication**: JWT, bcryptjs

## Prerequisites

- Node.js (v16 or higher)
- MongoDB (v5 or higher)
- Razorpay account (test credentials)
- Google AI API key

## Installation

1. **Clone the repository**
   ```bash
   cd backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   
   Update `.env` file with your credentials:
   ```env
   MONGODB_URI=mongodb://localhost:27017/expense-intelligence
   JWT_SECRET=your_super_secret_jwt_key_min_32_chars
   PORT=3000
   NODE_ENV=development
   
   # Razorpay (Test Mode)
   RAZORPAY_KEY_ID=your_test_key_id
   RAZORPAY_KEY_SECRET=your_test_key_secret
   RAZORPAY_WEBHOOK_SECRET=your_webhook_secret
   
   # Google AI
   GOOGLE_AI_API_KEY=your_google_ai_api_key
   
   # Encryption
   ENCRYPTION_KEY=generate_with_crypto_randomBytes_32_hex
   ```

4. **Start MongoDB**
   ```bash
   mongod
   ```

5. **Run the application**
   
   Development mode:
   ```bash
   npm run dev
   ```
   
   Production mode:
   ```bash
   npm start
   ```

6. **Access the application**
   
   Open your browser and navigate to: `http://localhost:3000`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/me` - Get current user (protected)

### Expenses
- `POST /api/expenses` - Create expense (protected)
- `GET /api/expenses` - Get all expenses with filters (protected)
- `GET /api/expenses/:id` - Get single expense (protected)
- `PUT /api/expenses/:id` - Update expense (protected)
- `DELETE /api/expenses/:id` - Delete expense (protected)
- `GET /api/expenses/category/:category` - Get by category (protected)
- `GET /api/expenses/filter/recurring` - Get recurring expenses (protected)

### Payments
- `POST /api/payments/create-order` - Create Razorpay order (protected)
- `POST /api/payments/verify` - Verify payment (protected)
- `GET /api/payments/history` - Payment history (protected)

### Webhooks
- `POST /api/webhook/razorpay` - Razorpay webhook handler

### Budgets
- `POST /api/budgets` - Create/update budget (protected)
- `GET /api/budgets` - Get all budgets (protected)
- `DELETE /api/budgets/:id` - Delete budget (protected)
- `GET /api/budgets/alerts/list` - Get budget alerts (protected)

### Analytics
- `GET /api/analytics/monthly` - Monthly analytics (protected)
- `GET /api/analytics/category-breakdown` - Category breakdown (protected)
- `GET /api/analytics/trends` - Spending trends (protected)
- `GET /api/analytics/dashboard` - Complete dashboard data (protected)

### AI Insights
- `GET /api/insights/recommendations` - Personalized recommendations (protected)
- `GET /api/insights/patterns` - Spending pattern analysis (protected)
- `GET /api/insights/optimize-budget` - Budget optimization (protected)

## Razorpay Webhook Setup

1. Login to Razorpay Dashboard
2. Go to Settings → Webhooks
3. Add webhook URL: `https://yourdomain.com/api/webhook/razorpay`
4. Select events: `payment.captured`, `payment.failed`, `subscription.charged`
5. Copy the webhook secret and add to `.env`

**Note**: Webhooks require HTTPS in production. For local testing, use tools like ngrok.

## Security Features

- JWT token authentication with HTTP-only cookies
- Password hashing with bcrypt (10 salt rounds)
- HTTPS enforcement in production
- Webhook signature verification (HMAC SHA256)
- AES-256 data encryption for sensitive fields
- Security headers (X-Frame-Options, X-XSS-Protection, etc.)
- Input validation and sanitization

## Project Structure

```
backend/
├── config/
│   ├── database.js          # MongoDB connection
│   └── razorpay.js          # Razorpay client
├── controllers/
│   ├── authController.js    # Authentication logic
│   ├── expenseController.js # Expense CRUD
│   ├── paymentController.js # Payment processing
│   ├── webhookController.js # Webhook handling
│   ├── budgetController.js  # Budget management
│   ├── analyticsController.js # Analytics data
│   └── insightsController.js # AI insights
├── middleware/
│   ├── auth.js              # JWT verification
│   └── security.js          # Security headers
├── models/
│   ├── User.js              # User schema
│   ├── Expense.js           # Expense schema
│   └── Budget.js            # Budget schema
├── routes/
│   ├── auth.js              # Auth routes
│   ├── expenses.js          # Expense routes
│   ├── payments.js          # Payment routes
│   ├── webhook.js           # Webhook routes
│   ├── budgets.js           # Budget routes
│   ├── analytics.js         # Analytics routes
│   └── insights.js          # Insights routes
├── services/
│   └── aiService.js         # Google AI integration
├── utils/
│   ├── encryption.js        # Encryption utilities
│   └── validators.js        # Input validation
├── views/
│   ├── layout.ejs           # Main layout
│   ├── index.ejs            # Landing page
│   ├── auth/                # Auth pages
│   ├── dashboard/           # Dashboard
│   ├── expenses/            # Expenses page
│   ├── budgets/             # Budgets page
│   └── analytics/           # Analytics page
├── public/
│   ├── css/
│   │   └── style.css        # Styles
│   └── js/
│       ├── main.js          # Common utilities
│       ├── dashboard.js     # Dashboard logic
│       ├── expenses.js      # Expenses logic
│       ├── budgets.js       # Budgets logic
│       └── analytics.js     # Analytics logic
├── .env                     # Environment variables
├── .gitignore              # Git ignore
├── package.json            # Dependencies
└── server.js               # Main server file
```

## Usage

1. **Register an account** at `/register`
2. **Login** at `/login`
3. **Add expenses** manually or via Razorpay payments
4. **Set budgets** for different categories
5. **View analytics** and AI-powered insights
6. **Track spending** with visual charts

## AI Features

The platform uses Google's Generative AI (Gemini) for:

- **Automatic Categorization**: Expenses are categorized into Food, Transport, Shopping, Bills, Entertainment, Healthcare, Education, Investment, or Other
- **Recurring Detection**: Identifies subscription-based expenses
- **Spending Patterns**: Analyzes trends and unusual spending
- **Recommendations**: Provides personalized financial advice
- **Budget Optimization**: Suggests optimal budget allocations

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

ISC

## Support

For issues and questions, please create an issue in the repository.

---

**Built with ❤️ using Node.js, Express, MongoDB, and AI**
