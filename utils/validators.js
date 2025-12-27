/**
 * Validate email format
 * @param {string} email 
 * @returns {boolean}
 */
const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
};

/**
 * Validate password strength
 * @param {string} password 
 * @returns {object} { valid: boolean, message: string }
 */
const isValidPassword = (password) => {
    if (!password || password.length < 8) {
        return { valid: false, message: 'Password must be at least 8 characters long' };
    }

    if (!/[A-Z]/.test(password)) {
        return { valid: false, message: 'Password must contain at least one uppercase letter' };
    }

    if (!/[a-z]/.test(password)) {
        return { valid: false, message: 'Password must contain at least one lowercase letter' };
    }

    if (!/[0-9]/.test(password)) {
        return { valid: false, message: 'Password must contain at least one number' };
    }

    return { valid: true, message: 'Password is valid' };
};

/**
 * Validate amount
 * @param {number} amount 
 * @returns {boolean}
 */
const isValidAmount = (amount) => {
    return typeof amount === 'number' && amount > 0 && isFinite(amount);
};

/**
 * Validate date
 * @param {string|Date} date 
 * @returns {boolean}
 */
const isValidDate = (date) => {
    const d = new Date(date);
    return d instanceof Date && !isNaN(d);
};

module.exports = {
    isValidEmail,
    isValidPassword,
    isValidAmount,
    isValidDate
};
