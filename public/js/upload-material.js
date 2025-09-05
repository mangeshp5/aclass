// A reusable function for showing notifications on the page
function showNotification(message, type = 'success') {
    const container = document.getElementById('notification-container');
    if (!container) {
        console.error('Notification container not found!');
        return;
    }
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
    if (!token) {
        alert('Authentication error. You are not logged in. Redirecting to login page.');
        window.location.href = '/index.html';
        return;
    }
    const authHeader = { 'Authorization': `Bearer ${token}` };

    // --- DOM Elements ---
    const uploadForm = document.getElementById('upload-form');
    const batchSelect = document.getElementById('batch-select');
    const materialsTableBody = document.getElementById('materials-table-body');

    /**
     * Fetches all batches to populate the dropdown.
     */
    const populateBatches = async () => {
        try {
            const res = await fetch('/api/batches', { headers: authHeader });
            if (!res.ok) throw new Error("Could not fetch batches.");
            const batches = await res.json();
            batchSelect.innerHTML = '<option value="">-- Select a Batch --</option>';
            batches.forEach(b => {
                batchSelect.innerHTML += `<option value="${b._id}">${b.name}</option>`;
            });
        } catch (error) {
            console.error('Failed to load batches', error);
            batchSelect.innerHTML = `<option value="">${error.message}</option>`;
        }
    };

    /**
     * Handles the form submission for uploading new material.
     */
    uploadForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(uploadForm);
        const button = e.target.querySelector('button');
        button.disabled = true;
        button.textContent = 'Uploading...';

        try {
            // IMPORTANT: When using FormData with files, we do NOT set the 'Content-Type' header ourselves.
            // The browser sets it to 'multipart/form-data' automatically with the correct boundary.
            const res = await fetch('/api/study-materials/upload', {
                method: 'POST',
                headers: { 
                    'Authorization': `Bearer ${token}` 
                },
                body: formData
            });

            const result = await res.json();
            if (!res.ok) throw new Error(result.message);

            showNotification(result.message);
            uploadForm.reset();
            loadAllMaterials(); // Refresh the list after a successful upload
            
        } catch (error) {
            showNotification(error.message, 'error');
        } finally {
            button.disabled = false;
            button.textContent = 'Upload Material';
        }
    });

    /**
     * Fetches all previously uploaded materials and renders them into the table.
     */
    const loadAllMaterials = async () => {
        materialsTableBody.innerHTML = '<tr><td colspan="5" style="text-align:center;">Loading...</td></tr>';
        try {
            const res = await fetch('/api/study-materials', { headers: authHeader });
            if (!res.ok) throw new Error((await res.json()).message);
            const materials = await res.json();

            if (materials.length === 0) {
                materialsTableBody.innerHTML = '<tr><td colspan="5" style="text-align:center;">No materials have been uploaded yet.</td></tr>';
                return;
            }

            materialsTableBody.innerHTML = materials.map(m => {
                const fileUrl = `/${m.filePath.replace(/\\/g, '/')}`;
                return `
                    <tr id="material-row-${m._id}">
                        <td>${m.title}</td>
                        <td>${m.batch ? m.batch.name : 'N/A'}</td>
                        <td>${m.fileName}</td>
                        <td>${new Date(m.createdAt).toLocaleDateString()}</td>
                        <td>
                            <a href="${fileUrl}" target="_blank" rel="noopener noreferrer" class="btn-primary btn-sm">View</a>
                            <button class="btn-sm btn-danger btn-delete-material" data-id="${m._id}">Delete</button>
                        </td>
                    </tr>
                `;
            }).join('');
        } catch (error) {
            materialsTableBody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:red;">${error.message}</td></tr>`;
        }
    };

    /**
     * Handles clicks on the delete button using event delegation.
     */
    materialsTableBody.addEventListener('click', async (e) => {
        if (e.target.classList.contains('btn-delete-material')) {
            const materialId = e.target.dataset.id;
            if (!confirm('Are you sure you want to permanently delete this material? This action cannot be undone.')) {
                return;
            }

            try {
                const res = await fetch(`/api/study-materials/${materialId}`, {
                    method: 'DELETE',
                    headers: authHeader
                });
                const result = await res.json();
                if (!res.ok) throw new Error(result.message);

                showNotification(result.message);
                // Remove the row from the table visually without a full page reload
                document.getElementById(`material-row-${materialId}`).remove();

            } catch (error) {
                showNotification(error.message, 'error');
            }
        }
    });

    // --- Initial Page Load ---
    populateBatches();
    loadAllMaterials();
});