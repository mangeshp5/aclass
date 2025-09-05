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

    // --- DOM Elements ---
    const profileForm = document.getElementById('profile-form');
    const editProfileBtn = document.getElementById('edit-profile-btn');
    const formActions = document.getElementById('form-actions');
    const cancelEditBtn = document.getElementById('cancel-edit-btn');
    
    // Get all editable fields
    const editableFields = [
        document.getElementById('profile-name'),
        document.getElementById('profile-contact'),
        document.getElementById('profile-password')
    ];

    /**
     * Toggles the form between read-only and edit mode.
     * @param {boolean} isEditMode - True to enable editing, false to disable.
     */
    const toggleEditMode = (isEditMode) => {
        editableFields.forEach(field => field.disabled = !isEditMode);
        
        if (isEditMode) {
            editProfileBtn.style.display = 'none';
            formActions.style.display = 'flex';
        } else {
            editProfileBtn.style.display = 'block';
            formActions.style.display = 'none';
            document.getElementById('profile-password').value = ''; // Clear password field on cancel
        }
    };

    /**
     * Fetches the student's full profile and populates the form.
     */
    const loadProfile = async () => {
        try {
            // DEFINITIVE FIX: Use the correct, secure API endpoint.
            const res = await fetch('/api/student-dashboard/my-profile', { headers: authHeader });
            
            if (!res.ok) {
                const errorData = await res.json();
                throw new Error(errorData.message || 'Could not fetch your profile data.');
            }
            const data = await res.json();
            
            // Populate non-editable fields
            document.getElementById('profile-studentId').value = data.studentId;
            document.getElementById('profile-email').value = data.email;
            document.getElementById('profile-batch').value = data.batch ? data.batch.name : 'Not Assigned';
            document.getElementById('profile-fees').value = `Paid ₹${data.feesPaid.toLocaleString('en-IN')} of ₹${data.totalFees.toLocaleString('en-IN')}`;

            // Populate editable fields
            document.getElementById('profile-name').value = data.name;
            document.getElementById('profile-contact').value = data.contact;

        } catch (error) {
            showNotification(error.message, 'error');
            // Disable the form if data can't be loaded
            document.querySelector('.page-content').innerHTML = `<h2>Error</h2><p>${error.message}</p>`;
        }
    };

    // --- Event Listeners ---
    editProfileBtn.addEventListener('click', () => toggleEditMode(true));
    cancelEditBtn.addEventListener('click', () => {
        toggleEditMode(false);
        loadProfile(); // Reload original data on cancel to discard changes
    });

    /**
     * Handles the submission of the profile update form.
     */
    profileForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const name = document.getElementById('profile-name').value;
        const contact = document.getElementById('profile-contact').value;
        const password = document.getElementById('profile-password').value;

        const dataToUpdate = { name, contact };
        
        if (password) {
            if (password.length < 6) {
                showNotification('New password must be at least 6 characters long.', 'error');
                return;
            }
            dataToUpdate.password = password;
        }

        try {
            const res = await fetch('/api/student-dashboard/my-profile', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', ...authHeader },
                body: JSON.stringify(dataToUpdate)
            });
            const result = await res.json();
            if (!res.ok) throw new Error(result.message);

            showNotification(result.message);
            toggleEditMode(false); // Go back to read-only mode after successful update
            
        } catch (error) {
            showNotification(error.message, 'error');
        }
    });

    // --- Logout Logic ---
    document.getElementById('logout-btn').addEventListener('click', () => {
        localStorage.removeItem('authToken');
        window.location.href = '/index.html';
    });

    // --- Initial Load ---
    loadProfile();
});