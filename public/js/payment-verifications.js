// A reusable function for showing notifications
function showNotification(message, type = 'success') {
    const container = document.getElementById('notification-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `notification-toast ${type}`;
    const icon = type === 'success' ? '✔' : '✖';
    toast.innerHTML = `<div class="notification-icon">${icon}</div><div class="notification-message">${message}</div>`;
    container.appendChild(toast);
    setTimeout(() => { toast.classList.add('show'); }, 100);
    setTimeout(() => {
        toast.classList.remove('show');
        toast.addEventListener('transitionend', () => { if (toast.parentElement) toast.remove(); });
    }, 4000);
}

document.addEventListener('DOMContentLoaded', () => {
    // --- Authentication ---
    const token = localStorage.getItem('authToken');
    if (!token) { window.location.href = '/index.html'; return; }
    // Create the reusable header for all authenticated API calls on this page
    const authHeader = { 'Authorization': `Bearer ${token}` };

    // --- DOM Elements ---
    const pendingTableBody = document.getElementById('pending-payments-table');

    /**
     * Fetches and displays all payments with a 'pending' status.
     */
    const loadPendingPayments = async () => {
        pendingTableBody.innerHTML = '<tr><td colspan="6" style="text-align:center;">Loading pending verifications...</td></tr>';
        try {
            // DEFINITIVE FIX: Add the authHeader to the fetch request.
            const res = await fetch('/api/payments/pending', { headers: authHeader });
            
            if (!res.ok) {
                const errorData = await res.json();
                throw new Error(errorData.message || 'Could not fetch pending payments.');
            }
            
            const payments = await res.json();

            if (payments.length === 0) {
                pendingTableBody.innerHTML = '<tr><td colspan="6" style="text-align:center;">No pending payments to verify. Great work!</td></tr>';
                return;
            }

            pendingTableBody.innerHTML = payments.map(p => {
                // Correctly format the URL for the screenshot
                const screenshotUrl = `/${p.screenshotPath.replace(/\\/g, '/')}`;
                
                return `
                    <tr id="payment-row-${p._id}">
                        <td>${new Date(p.createdAt).toLocaleString()}</td>
                        <td>${p.student ? `${p.student.name} (${p.student.studentId})` : 'Deleted Student'}</td>
                        <td><strong>₹${p.amount.toLocaleString('en-IN')}</strong></td>
                        <td>${p.upiTransactionId}</td>
                        <td>
                            <a href="${screenshotUrl}" target="_blank" rel="noopener noreferrer" class="btn-secondary btn-sm">View Proof</a>
                        </td>
                        <td>
                            <button class="btn-primary btn-sm btn-approve" data-id="${p._id}">Approve</button>
                        </td>
                    </tr>
                `;
            }).join('');

        } catch (error) {
            pendingTableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:red;">${error.message}</td></tr>`;
        }
    };

    /**
     * Handles clicks on the 'Approve' button using event delegation.
     */
    pendingTableBody.addEventListener('click', async (e) => {
        if (e.target.classList.contains('btn-approve')) {
            const paymentId = e.target.dataset.id;
            
            if (!confirm('IMPORTANT: Have you manually verified this payment in your bank/UPI app? This action will update the student\'s fee record and cannot be undone.')) {
                return;
            }

            e.target.disabled = true;
            e.target.textContent = 'Approving...';

            try {
                // DEFINITIVE FIX: Add the authHeader to the approve request.
                const res = await fetch(`/api/payments/${paymentId}/approve`, {
                    method: 'PATCH',
                    headers: authHeader
                });
                const result = await res.json();
                if (!res.ok) throw new Error(result.message);
                
                showNotification(result.message);
                
                // Remove the row from the table after successful approval
                document.getElementById(`payment-row-${paymentId}`).remove();
                
                // If no more rows are left, show the "no pending payments" message
                if (pendingTableBody.children.length === 0) {
                     pendingTableBody.innerHTML = '<tr><td colspan="6" style="text-align:center;">No pending payments to verify. Great work!</td></tr>';
                }

            } catch (error) {
                showNotification(error.message, 'error');
                e.target.disabled = false;
                e.target.textContent = 'Approve';
            }
        }
    });

    // --- Initial Load ---
    loadPendingPayments();
});