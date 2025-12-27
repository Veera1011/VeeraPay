// VeeraPay Payments - Razorpay Integration

let currentUser = null;

// Load payment history
async function loadPaymentHistory() {
    try {
        const data = await apiCall('/api/payments/history');

        if (data.success) {
            const tbody = document.getElementById('paymentHistoryBody');
            tbody.innerHTML = '';

            if (data.payments.length === 0) {
                tbody.innerHTML = `
          <tr>
            <td colspan="6" style="text-align: center; padding: 2rem; color: var(--text-tertiary);">
              <i class="fas fa-inbox"></i><br>
              No payments yet. Make your first payment to get started!
            </td>
          </tr>
        `;
                return;
            }

            data.payments.forEach(payment => {
                const row = document.createElement('tr');
                row.innerHTML = `
          <td>${formatDate(payment.createdAt)}</td>
          <td>${payment.description || 'Payment'}</td>
          <td><code style="font-size: 0.85rem;">${payment.razorpayOrderId || '-'}</code></td>
          <td><code style="font-size: 0.85rem;">${payment.razorpayPaymentId || '-'}</code></td>
          <td><strong>${formatCurrency(payment.amount)}</strong></td>
          <td>
            <span class="badge badge-${payment.paymentMethod === 'Razorpay' ? 'investment' : 'other'}">
              ${payment.paymentMethod}
            </span>
          </td>
        `;
                tbody.appendChild(row);
            });
        }
    } catch (error) {
        console.error('Error loading payment history:', error);
        document.getElementById('paymentHistoryBody').innerHTML = `
      <tr>
        <td colspan="6" style="text-align: center; padding: 2rem; color: var(--danger-red);">
          <i class="fas fa-exclamation-triangle"></i> Error loading payment history
        </td>
      </tr>
    `;
    }
}

// Get current user
async function getCurrentUser() {
    try {
        const data = await apiCall('/api/auth/me');
        if (data.success) {
            currentUser = data.user;
            return data.user;
        }
    } catch (error) {
        console.error('Error getting user:', error);
        window.location.href = '/login';
    }
}

// Modal handling
const modal = document.getElementById('paymentModal');
const makePaymentBtn = document.getElementById('makePaymentBtn');
const closeBtn = document.querySelector('.close');

if (makePaymentBtn) {
    makePaymentBtn.addEventListener('click', () => {
        modal.style.display = 'block';
    });
}

if (closeBtn) {
    closeBtn.addEventListener('click', () => {
        modal.style.display = 'none';
    });
}

// Payment form submission
const paymentForm = document.getElementById('paymentForm');
if (paymentForm) {
    paymentForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const amount = parseFloat(document.getElementById('amount').value);
        const description = document.getElementById('description').value;
        const category = document.getElementById('category').value;

        if (!currentUser) {
            await getCurrentUser();
        }

        if (!currentUser) {
            alert('Please login to make a payment');
            return;
        }

        const submitBtn = paymentForm.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<div class="loading"></div> Creating order...';
        submitBtn.disabled = true;

        try {
            // Create Razorpay order
            const orderData = await apiCall('/api/payments/create-order', {
                method: 'POST',
                body: JSON.stringify({
                    amount,
                    description,
                    category
                })
            });

            if (!orderData.success) {
                throw new Error(orderData.message || 'Failed to create order');
            }

            console.log('Order created:', orderData);
            console.log('Razorpay Key:', orderData.key);

            // Razorpay checkout options
            const options = {
                key: orderData.key, // This is the Razorpay Key ID
                amount: orderData.order.amount,
                currency: orderData.order.currency || 'INR',
                name: 'VeeraPay',
                description: description,
                order_id: orderData.order.id,
                prefill: {
                    name: currentUser.name,
                    email: currentUser.email,
                    contact: currentUser.phone || ''
                },
                theme: {
                    color: '#2563EB'
                },
                handler: async function (response) {
                    // Payment successful - verify
                    try {
                        const verifyData = await apiCall('/api/payments/verify', {
                            method: 'POST',
                            body: JSON.stringify({
                                razorpay_order_id: response.razorpay_order_id,
                                razorpay_payment_id: response.razorpay_payment_id,
                                razorpay_signature: response.razorpay_signature,
                                description,
                                category
                            })
                        });

                        if (verifyData.success) {
                            // Show success message
                            const message = document.createElement('div');
                            message.className = 'message success';
                            message.style.position = 'fixed';
                            message.style.top = '20px';
                            message.style.right = '20px';
                            message.style.zIndex = '3000';
                            message.innerHTML = '<i class="fas fa-check-circle"></i> Payment successful! Expense added.';
                            document.body.appendChild(message);
                            setTimeout(() => message.remove(), 5000);

                            // Close modal and reload
                            modal.style.display = 'none';
                            paymentForm.reset();
                            loadPaymentHistory();
                        }
                    } catch (error) {
                        console.error('Payment verification error:', error);
                        alert('Payment completed but verification failed. Please contact support.');
                    }
                },
                modal: {
                    ondismiss: function () {
                        submitBtn.innerHTML = originalText;
                        submitBtn.disabled = false;
                    }
                }
            };

            console.log('Razorpay options:', options);

            // Check if Razorpay is loaded
            if (typeof Razorpay === 'undefined') {
                throw new Error('Razorpay SDK not loaded. Please refresh the page.');
            }

            // Open Razorpay checkout
            const rzp = new Razorpay(options);

            rzp.on('payment.failed', function (response) {
                console.error('Payment failed:', response);
                alert('Payment failed: ' + response.error.description);
                submitBtn.innerHTML = originalText;
                submitBtn.disabled = false;
            });

            rzp.open();
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;

        } catch (error) {
            console.error('Payment error:', error);
            alert('Error creating payment: ' + error.message);
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    });
}

// Load data on page load
document.addEventListener('DOMContentLoaded', async () => {
    await getCurrentUser();
    loadPaymentHistory();
});
