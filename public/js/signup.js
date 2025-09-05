// Add the reusable showNotification function at the top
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
    const signupForm = document.getElementById('signup-form');
    const batchSelect = document.getElementById('batch-select');

    /**
     * Fetches available batches and populates the dropdown.
     */
    const populateBatches = async () => {
        try {
            const response = await fetch('/api/batches');
            if (!response.ok) throw new Error('Could not fetch batches.');
            
            const batches = await response.json();
            batchSelect.innerHTML = '<option value="">-- Select Your Batch --</option>';
            batches.forEach(batch => {
                const option = document.createElement('option');
                option.value = batch._id;
                option.textContent = batch.name;
                batchSelect.appendChild(option);
            });
        } catch (error) {
            console.error(error);
            batchSelect.innerHTML = '<option value="">Could not load batches</option>';
            showNotification(error.message, 'error');
        }
    };

    /**
     * Handles the form submission for student signup.
     */
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const formData = new FormData(signupForm);
        const data = Object.fromEntries(formData.entries());

        if (data.password.length < 6) {
            showNotification('Password must be at least 6 characters long.', 'error');
            return;
        }

        const button = e.target.querySelector('button');
        button.disabled = true;
        button.textContent = 'Creating Account...';

        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || 'Signup failed.');
            }
            
            showNotification('Account created successfully! Redirecting...');

            // Save token to localStorage to log the user in automatically
            localStorage.setItem('authToken', result.token);

            // Redirect to the student dashboard after a short delay
            setTimeout(() => {
                window.location.href = '/student-dashboard.html';
            }, 1500);

        } catch (error) {
            showNotification(error.message, 'error');
            button.disabled = false;
            button.textContent = 'Create Account';
        }
    });

    // --- Initial Load ---
    populateBatches();
});