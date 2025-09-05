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
    const token = localStorage.getItem('authToken');
    if (!token) { window.location.href = '/index.html'; return; }
    const authHeader = { 'Authorization': `Bearer ${token}` };

    const settingsForm = document.getElementById('upi-settings-form');
    const upiIdInput = document.getElementById('upiId');
    const upiNameInput = document.getElementById('upiName');

    /**
     * Fetches existing UPI settings from the server to pre-fill the form.
     */
    const loadUpiSettings = async () => {
        try {
            // This student-facing route is safe to use as it only returns public info
            const res = await fetch('/api/payments/upi-details', { headers: authHeader });
            if (res.ok) {
                const data = await res.json();
                upiIdInput.value = data.upiId || '';
                upiNameInput.value = data.upiName || '';
            } else {
                console.log("No existing UPI settings found. Admin can set them now.");
            }
        } catch (error) {
            console.error('Error loading UPI settings:', error);
        }
    };

    /**
     * Handles the form submission to save the UPI details.
     */
    settingsForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const upiId = upiIdInput.value;
        const upiName = upiNameInput.value;

        const button = e.target.querySelector('button');
        button.disabled = true;
        button.textContent = 'Saving...';

        try {
            const res = await fetch('/api/payments/settings/upi', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...authHeader },
                body: JSON.stringify({ upiId, upiName })
            });
            const result = await res.json();
            if (!res.ok) throw new Error(result.message);
            showNotification(result.message);
        } catch (error) {
            showNotification(error.message, 'error');
        } finally {
            button.disabled = false;
            button.textContent = 'Save Settings';
        }
    });

    // --- Initial Load ---
    loadUpiSettings();
});