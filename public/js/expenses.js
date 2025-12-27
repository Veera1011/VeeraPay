// Expenses page JavaScript

let currentPage = 1;
let currentFilters = {};

// Load expenses
async function loadExpenses() {
    try {
        const params = new URLSearchParams({
            page: currentPage,
            ...currentFilters
        });

        const data = await apiCall(`/api/expenses?${params}`);

        if (data.success) {
            displayExpenses(data.expenses);
            displayPagination(data.currentPage, data.totalPages);
        }
    } catch (error) {
        console.error('Error loading expenses:', error);
    }
}

// Display expenses in table
function displayExpenses(expenses) {
    const tbody = document.getElementById('expensesTableBody');
    tbody.innerHTML = '';

    if (expenses.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">No payments found</td></tr>';
        return;
    }

    expenses.forEach(expense => {
        const row = document.createElement('tr');
        row.innerHTML = `
      <td>${formatDate(expense.date)}</td>
      <td>${expense.description}</td>
      <td><span class="badge" style="background: ${getCategoryColor(expense.category)}">${expense.category}</span></td>
      <td>${formatCurrency(expense.amount)}</td>
      <td>${expense.paymentMethod}</td>
    `;
        tbody.appendChild(row);
    });
}

// Display pagination
function displayPagination(current, total) {
    const container = document.getElementById('pagination');
    container.innerHTML = '';

    for (let i = 1; i <= total; i++) {
        const btn = document.createElement('button');
        btn.textContent = i;
        btn.className = i === current ? 'btn btn-primary' : 'btn btn-secondary';
        btn.onclick = () => {
            currentPage = i;
            loadExpenses();
        };
        container.appendChild(btn);
    }
}

// Apply filters
document.getElementById('applyFilters')?.addEventListener('click', () => {
    currentFilters = {
        category: document.getElementById('categoryFilter').value,
        startDate: document.getElementById('startDate').value,
        endDate: document.getElementById('endDate').value
    };
    currentPage = 1;
    loadExpenses();
});

// Clear filters
document.getElementById('clearFilters')?.addEventListener('click', () => {
    document.getElementById('categoryFilter').value = '';
    document.getElementById('startDate').value = '';
    document.getElementById('endDate').value = '';
    currentFilters = {};
    currentPage = 1;
    loadExpenses();
});

// Load expenses on page load
document.addEventListener('DOMContentLoaded', loadExpenses);
