// Budgets page JavaScript

// Load budgets
async function loadBudgets() {
    try {
        const data = await apiCall('/api/budgets');

        if (data.success) {
            displayBudgets(data.budgets);
        }
    } catch (error) {
        console.error('Error loading budgets:', error);
    }
}

// Display budgets
function displayBudgets(budgets) {
    const container = document.getElementById('budgetsGrid');
    container.innerHTML = '';

    if (budgets.length === 0) {
        container.innerHTML = '<p>No budgets set. Click "Add Budget" to create one.</p>';
        return;
    }

    budgets.forEach(budget => {
        const card = document.createElement('div');
        card.className = 'budget-card';

        const progressClass = budget.isOverBudget ? 'danger' :
            budget.shouldAlert ? 'warning' : '';

        card.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
        <h3>${budget.category}</h3>
        <button class="btn-icon" onclick="deleteBudget('${budget._id}')">
          <i class="fas fa-trash"></i>
        </button>
      </div>
      
      <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
        <span>Spent: ${formatCurrency(budget.spent)}</span>
        <span>Limit: ${formatCurrency(budget.limit)}</span>
      </div>
      
      <div class="progress-bar">
        <div class="progress-fill ${progressClass}" style="width: ${Math.min(budget.percentageUsed, 100)}%"></div>
      </div>
      
      <div style="display: flex; justify-content: space-between; margin-top: 0.5rem;">
        <span>${budget.percentageUsed}% used</span>
        <span style="color: ${budget.remaining >= 0 ? 'var(--success-color)' : 'var(--danger-color)'}">
          ${budget.remaining >= 0 ? 'Remaining' : 'Over'}: ${formatCurrency(Math.abs(budget.remaining))}
        </span>
      </div>
      
      ${budget.shouldAlert ? '<div class="alert-badge" style="margin-top: 1rem; padding: 0.5rem; background: var(--warning-color); color: white; border-radius: 4px; text-align: center;"><i class="fas fa-exclamation-triangle"></i> Alert threshold reached!</div>' : ''}
    `;

        container.appendChild(card);
    });
}

// Add budget
document.getElementById('addBudgetBtn')?.addEventListener('click', () => {
    document.getElementById('modalTitle').textContent = 'Add Budget';
    document.getElementById('budgetForm').reset();
    document.getElementById('budgetId').value = '';
    openModal('budgetModal');
});

// Delete budget
async function deleteBudget(id) {
    if (!confirm('Are you sure you want to delete this budget?')) return;

    try {
        const data = await apiCall(`/api/budgets/${id}`, {
            method: 'DELETE'
        });

        if (data.success) {
            loadBudgets();
        }
    } catch (error) {
        console.error('Error deleting budget:', error);
    }
}

// Save budget
document.getElementById('budgetForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const formData = {
        category: document.getElementById('category').value,
        limit: parseFloat(document.getElementById('limit').value),
        alertThreshold: parseInt(document.getElementById('alertThreshold').value),
        alertEnabled: document.getElementById('alertEnabled').checked
    };

    try {
        const data = await apiCall('/api/budgets', {
            method: 'POST',
            body: JSON.stringify(formData)
        });

        if (data.success) {
            closeModal('budgetModal');
            loadBudgets();
        }
    } catch (error) {
        console.error('Error saving budget:', error);
        alert('Failed to save budget');
    }
});

// Load budgets on page load
document.addEventListener('DOMContentLoaded', loadBudgets);
