// VeeraPay Dashboard - Enhanced with percentage changes

let categoryChart = null;
let previousMonthData = null;

// Load dashboard data
async function loadDashboard() {
    try {
        const data = await apiCall('/api/analytics/dashboard');

        if (data.success) {
            await updateStatsWithChanges(data.dashboard);
            loadCategoryChart(data.dashboard.categoryBreakdown);
            loadRecentExpenses();
            loadRecommendations();
            loadBudgetAlerts();
        }
    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
}

// Update stats with percentage changes
async function updateStatsWithChanges(dashboard) {
    // Get previous month data for comparison
    const now = new Date();
    const prevMonth = now.getMonth() === 0 ? 11 : now.getMonth() - 1;
    const prevYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();

    try {
        const prevData = await apiCall(`/api/analytics/monthly?month=${prevMonth + 1}&year=${prevYear}`);

        // Update monthly total with change
        const monthlyElement = document.getElementById('monthlyTotal');
        monthlyElement.textContent = formatCurrency(dashboard.monthly.total);

        if (prevData.success) {
            const change = formatPercentageChange(dashboard.monthly.total, prevData.summary.totalSpending);
            if (change) {
                const changeSpan = document.createElement('small');
                changeSpan.className = `stat-change ${change.isPositive ? 'negative' : 'positive'}`;
                changeSpan.innerHTML = `<i class="fas fa-arrow-${change.isPositive ? 'up' : 'down'}"></i> ${change.formatted} vs last month`;
                monthlyElement.parentElement.appendChild(changeSpan);
            }
        }
    } catch (error) {
        console.log('Could not fetch previous month data');
    }

    // Update other stats
    document.getElementById('yearlyTotal').textContent = formatCurrency(dashboard.yearly.total);
    document.getElementById('transactionCount').textContent = dashboard.monthly.count;
    document.getElementById('budgetCount').textContent = dashboard.budgets;
}

// Load category chart with gradient colors
function loadCategoryChart(categoryBreakdown) {
    const ctx = document.getElementById('categoryChart');

    if (!ctx) return;

    const categories = Object.keys(categoryBreakdown);
    const amounts = Object.values(categoryBreakdown);
    const colors = categories.map(cat => getCategoryColor(cat));

    if (categoryChart) {
        categoryChart.destroy();
    }

    categoryChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: categories,
            datasets: [{
                data: amounts,
                backgroundColor: colors,
                borderWidth: 2,
                borderColor: '#FFFFFF'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 15,
                        font: {
                            family: 'Inter, sans-serif',
                            size: 12
                        },
                        usePointStyle: true,
                        pointStyle: 'circle'
                    }
                },
                tooltip: {
                    backgroundColor: '#111827',
                    titleFont: {
                        family: 'Poppins, sans-serif',
                        size: 14
                    },
                    bodyFont: {
                        family: 'Inter, sans-serif',
                        size: 13
                    },
                    padding: 12,
                    cornerRadius: 8,
                    callbacks: {
                        label: function (context) {
                            const label = context.label || '';
                            const value = formatCurrency(context.parsed);
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = ((context.parsed / total) * 100).toFixed(1);
                            return `${label}: ${value} (${percentage}%)`;
                        }
                    }
                }
            },
            cutout: '65%'
        }
    });
}

// Load recent expenses with category badges
async function loadRecentExpenses() {
    try {
        const data = await apiCall('/api/expenses?limit=5');

        if (data.success) {
            const container = document.getElementById('recentExpenses');
            container.innerHTML = '';

            if (data.expenses.length === 0) {
                container.innerHTML = '<p class="text-muted">No expenses yet. Add your first expense to get started!</p>';
                return;
            }

            data.expenses.forEach(expense => {
                const item = document.createElement('div');
                item.className = 'expense-item';
                item.innerHTML = `
          <div>
            <strong>${expense.description}</strong>
            <br>
            <small class="text-muted">${formatDate(expense.date)}</small>
            <span class="badge ${getCategoryBadgeClass(expense.category)}" style="margin-left: 8px;">${expense.category}</span>
          </div>
          <div>
            <strong style="font-size: 1.1rem;">${formatCurrency(expense.amount)}</strong>
          </div>
        `;
                container.appendChild(item);
            });
        }
    } catch (error) {
        console.error('Error loading recent expenses:', error);
    }
}

// Load AI recommendations
async function loadRecommendations() {
    try {
        const data = await apiCall('/api/insights/recommendations');

        if (data.success) {
            const container = document.getElementById('recommendations');
            container.innerHTML = '';

            if (data.recommendations.length === 0) {
                container.innerHTML = '<p class="text-muted">Add more expenses to get personalized AI recommendations!</p>';
                return;
            }

            data.recommendations.forEach(rec => {
                const item = document.createElement('div');
                item.className = 'recommendation-item';
                item.innerHTML = `
          <h4><i class="fas fa-lightbulb" style="color: #F59E0B; margin-right: 8px;"></i>${rec.title}</h4>
          <p>${rec.description}</p>
          ${rec.potentialSavings ? `<small class="text-success fw-semibold"><i class="fas fa-piggy-bank"></i> Potential savings: ${formatCurrency(rec.potentialSavings)}</small>` : ''}
        `;
                container.appendChild(item);
            });
        }
    } catch (error) {
        console.error('Error loading recommendations:', error);
        document.getElementById('recommendations').innerHTML = '<p class="text-muted">Unable to load recommendations</p>';
    }
}

// Load budget alerts with color coding
async function loadBudgetAlerts() {
    try {
        const data = await apiCall('/api/budgets/alerts/list');

        if (data.success) {
            const container = document.getElementById('budgetAlerts');
            container.innerHTML = '';

            if (data.alerts.length === 0) {
                container.innerHTML = '<p class="text-success"><i class="fas fa-check-circle"></i> All budgets are on track! 🎉</p>';
                return;
            }

            data.alerts.forEach(alert => {
                const item = document.createElement('div');
                item.className = `alert-item ${alert.isOverBudget ? 'danger' : 'warning'}`;
                item.innerHTML = `
          <i class="fas fa-exclamation-triangle" style="margin-right: 8px;"></i>
          <div>
            <strong>${alert.category}</strong>
            <p>${alert.message}</p>
            <div class="progress-bar" style="margin-top: 8px;">
              <div class="progress-fill ${getProgressClass(alert.percentageUsed)}" style="width: ${Math.min(alert.percentageUsed, 100)}%"></div>
            </div>
          </div>
        `;
                container.appendChild(item);
            });
        }
    } catch (error) {
        console.error('Error loading budget alerts:', error);
    }
}

// Load dashboard on page load
document.addEventListener('DOMContentLoaded', loadDashboard);
