// You'll need the showNotification function at the top of this file
function showNotification(message, type = 'success') { /* ... */ }

document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('authToken');
    if (!token) { window.location.href = '/index.html'; return; }
    const authHeader = { 'Authorization': `Bearer ${token}` };

    const recipientTypeSelect = document.getElementById('recipientType');
    const recipientIdSelector = document.getElementById('recipient-id-selector');
    const recipientIdSelect = document.getElementById('recipientId');
    const messageForm = document.getElementById('send-message-form');

    const populateRecipientIdDropdown = async (type) => {
        recipientIdSelect.innerHTML = '';
        let endpoint = '';
        if (type === 'batch') {
            endpoint = '/api/batches';
        } else if (type === 'student') {
            endpoint = '/api/students';
        } else {
            return; // No dropdown needed for 'all'
        }

        try {
            const res = await fetch(endpoint, { headers: authHeader });
            const data = await res.json();
            data.forEach(item => {
                recipientIdSelect.innerHTML += `<option value="${item._id}">${item.name}</option>`;
            });
        } catch (error) { console.error('Failed to populate dropdown:', error); }
    };

    recipientTypeSelect.addEventListener('change', (e) => {
        const type = e.target.value;
        if (type === 'batch' || type === 'student') {
            recipientIdSelector.style.display = 'block';
            populateRecipientIdDropdown(type);
        } else {
            recipientIdSelector.style.display = 'none';
        }
    });

    messageForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(messageForm);
        const data = Object.fromEntries(formData.entries());
        
        try {
            const res = await fetch('/api/messages/send', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...authHeader },
                body: JSON.stringify(data)
            });
            const result = await res.json();
            if (!res.ok) throw new Error(result.message);
            showNotification(result.message);
            messageForm.reset();
            recipientIdSelector.style.display = 'none';
        } catch (error) { showNotification(error.message, 'error'); }
    });
});