// VeeraPay - Main JavaScript

// API helper function
async function apiCall(url, options = {}) {
    try {
        const response = await fetch(url, {
            ...options,
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            }
        });

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('API call error:', error);
        throw error;
    }
}

// Format currency (Indian Rupee)
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(amount);
}

// Format date
function formatDate(date) {
    return new Date(date).toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Format percentage change
function formatPercentageChange(current, previous) {
    if (!previous || previous === 0) return null;
    const change = ((current - previous) / previous) * 100;
    return {
        value: Math.abs(change).toFixed(1),
        isPositive: change >= 0,
        formatted: `${change >= 0 ? '+' : '-'}${Math.abs(change).toFixed(1)}%`
    };
}

// Show message
function showMessage(element, message, type = 'success') {
    element.className = `message ${type}`;
    element.textContent = message;
    element.style.display = 'block';

    setTimeout(() => {
        element.style.display = 'none';
    }, 5000);
}

// Modal helper
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'block';
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
    }
}

// Close modal on outside click
window.onclick = function (event) {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = 'none';
    }
};

// Close button handler
document.addEventListener('DOMContentLoaded', () => {
    const closeButtons = document.querySelectorAll('.close');
    closeButtons.forEach(btn => {
        btn.addEventListener('click', function () {
            this.closest('.modal').style.display = 'none';
        });
    });
});

// Category colors - Professional Trust Palette
const categoryColors = {
    'Food': '#F97316',           // Orange
    'Transport': '#3B82F6',      // Blue
    'Shopping': '#8B5CF6',       // Purple
    'Bills': '#A855F7',          // Purple
    'Entertainment': '#EC4899',  // Pink
    'Healthcare': '#10B981',     // Green
    'Education': '#6366F1',      // Indigo
    'Investment': '#14B8A6',     // Teal
    'Other': '#6B7280'           // Gray
};

// Get category color
function getCategoryColor(category) {
    return categoryColors[category] || categoryColors['Other'];
}

// Get category badge class
function getCategoryBadgeClass(category) {
    const classMap = {
        'Food': 'badge-food',
        'Transport': 'badge-transport',
        'Shopping': 'badge-shopping',
        'Bills': 'badge-bills',
        'Entertainment': 'badge-entertainment',
        'Healthcare': 'badge-healthcare',
        'Education': 'badge-education',
        'Investment': 'badge-investment',
        'Other': 'badge-other'
    };
    return classMap[category] || 'badge-other';
}

// Calculate progress bar class based on percentage
function getProgressClass(percentage) {
    if (percentage < 80) return '';
    if (percentage >= 80 && percentage < 100) return 'warning';
    return 'danger';
}

// Debounce function for search/filter
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Number animation
function animateValue(element, start, end, duration) {
    const range = end - start;
    const increment = range / (duration / 16);
    let current = start;

    const timer = setInterval(() => {
        current += increment;
        if ((increment > 0 && current >= end) || (increment < 0 && current <= end)) {
            current = end;
            clearInterval(timer);
        }
        element.textContent = formatCurrency(current);
    }, 16);
}

// Show loading state
function showLoading(element) {
    element.innerHTML = '<div class="loading"></div>';
}

// Hide loading state
function hideLoading(element, content) {
    element.innerHTML = content;
}
