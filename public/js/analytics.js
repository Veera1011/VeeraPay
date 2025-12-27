// Analytics page JavaScript

let trendsChart = null;
let categoryPieChart = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initializeSelectors();
    loadTrends();
    loadCategoryDistribution();
    loadMonthlyBreakdown();
});

// Initialize month/year selectors
function initializeSelectors() {
    const now = new Date();
    const monthSelect = document.getElementById('monthSelect');
    const yearSelect = document.getElementById('yearSelect');

    // Set current month
    monthSelect.value = now.getMonth();

    // Populate years (current and previous 5 years)
    for (let i = 0; i < 5; i++) {
        const year = now.getFullYear() - i;
        const option = document.createElement('option');
        option.value = year;
        option.textContent = year;
        yearSelect.appendChild(option);
    }

    // Add change listeners
    monthSelect.addEventListener('change', loadMonthlyBreakdown);
    yearSelect.addEventListener('change', loadMonthlyBreakdown);
}

// Load spending trends
async function loadTrends() {
    try {
        const data = await apiCall('/api/analytics/trends');

        if (data.success) {
            displayTrendsChart(data.trends);
        }
    } catch (error) {
        console.error('Error loading trends:', error);
    }
}

// Display trends chart
function displayTrendsChart(trends) {
    const ctx = document.getElementById('trendsChart');

    if (!ctx) return;

    if (trendsChart) {
        trendsChart.destroy();
    }

    trendsChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: trends.map(t => `${t.month} ${t.year}`),
            datasets: [{
                label: 'Total Spending',
                data: trends.map(t => t.total),
                borderColor: 'rgb(99, 102, 241)',
                backgroundColor: 'rgba(99, 102, 241, 0.1)',
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function (value) {
                            return '₹' + value.toLocaleString();
                        }
                    }
                }
            }
        }
    });
}

// Load category distribution
async function loadCategoryDistribution() {
    try {
        const data = await apiCall('/api/analytics/category-breakdown');

        if (data.success) {
            displayCategoryPieChart(data.categories);
        }
    } catch (error) {
        console.error('Error loading category distribution:', error);
    }
}

// Display category pie chart
function displayCategoryPieChart(categories) {
    const ctx = document.getElementById('categoryPieChart');

    if (!ctx) return;

    if (categoryPieChart) {
        categoryPieChart.destroy();
    }

    const colors = categories.map(c => getCategoryColor(c.category));

    categoryPieChart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: categories.map(c => c.category),
            datasets: [{
                data: categories.map(c => c.total),
                backgroundColor: colors
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

// Load monthly breakdown
async function loadMonthlyBreakdown() {
    const month = parseInt(document.getElementById('monthSelect').value) + 1;
    const year = document.getElementById('yearSelect').value;

    try {
        const data = await apiCall(`/api/analytics/monthly?month=${month}&year=${year}`);

        if (data.success) {
            displayMonthlyStats(data);
            displayTopExpenses(data.topExpenses);
        }
    } catch (error) {
        console.error('Error loading monthly breakdown:', error);
    }
}

// Display monthly stats
function displayMonthlyStats(data) {
    const container = document.getElementById('monthlyStats');
    container.innerHTML = `
    <div class="stat-card">
      <h3>${formatCurrency(data.summary.totalSpending)}</h3>
      <p>Total Spending</p>
    </div>
    <div class="stat-card">
      <h3>${data.summary.transactionCount}</h3>
      <p>Transactions</p>
    </div>
    <div class="stat-card">
      <h3>${formatCurrency(data.summary.averageTransaction)}</h3>
      <p>Average Transaction</p>
    </div>
  `;
}

// Display top expenses
function displayTopExpenses(expenses) {
    const container = document.getElementById('topExpenses');
    container.innerHTML = '';

    if (expenses.length === 0) {
        container.innerHTML = '<p>No expenses for this month</p>';
        return;
    }

    expenses.forEach((expense, index) => {
        const item = document.createElement('div');
        item.className = 'top-expense-item';
        item.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; padding: 1rem; border-bottom: 1px solid var(--border);">
        <div>
          <strong>#${index + 1} ${expense.description}</strong>
          <br>
          <small>${formatDate(expense.date)} • ${expense.category}</small>
        </div>
        <div>
          <strong>${formatCurrency(expense.amount)}</strong>
        </div>
      </div>
    `;
        container.appendChild(item);
    });
}
