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

    // --- Main Page Elements ---
    const studentsTableBody = document.getElementById('students-table-body');
    const addStudentForm = document.getElementById('add-student-form');
    const batchSelect = document.getElementById('batch-select'); // For the 'Add' form

    // --- Modal Elements ---
    const editModal = document.getElementById('edit-student-modal');
    const editForm = document.getElementById('edit-student-form');
    const editBatchSelect = document.getElementById('edit-batch-select'); // For the 'Edit' form
    const closeModalBtn = editModal.querySelector('.modal-close-btn');

    let allBatches = []; // Cache batches to avoid multiple API calls

    /**
     * Fetches all batches and populates both the 'Add' and 'Edit' form dropdowns.
     */
    const populateBatches = async () => {
        try {
            const res = await fetch('/api/batches', { headers: authHeader });
            if (!res.ok) throw new Error('Could not load batches.');
            
            allBatches = await res.json();
            
            batchSelect.innerHTML = '<option value="">-- Select a Batch --</option>';
            editBatchSelect.innerHTML = ''; // Start empty for the edit modal
            
            allBatches.forEach(batch => {
                batchSelect.innerHTML += `<option value="${batch._id}">${batch.name}</option>`;
                editBatchSelect.innerHTML += `<option value="${batch._id}">${batch.name}</option>`;
            });
        } catch (error) {
            console.error('Failed to load batches:', error);
            showNotification(error.message, 'error');
        }
    };

    /**
     * Fetches all students and renders them into the main table.
     */
    const displayStudents = async () => {
        try {
            const response = await fetch('/api/students', { headers: authHeader });
            if (!response.ok) throw new Error('Failed to fetch students.');
            
            const students = await response.json();
            studentsTableBody.innerHTML = ''; // Clear existing rows
            students.forEach(student => {
                const row = `
                    <tr>
                        <td>${student.studentId}</td>
                        <td>${student.name}</td>
                        <td>${student.batch ? student.batch.name : 'N/A'}</td>
                        <td>${student.contact || 'N/A'}</td>
                        <td><span class="status ${student.status}">${student.status}</span></td>
                        <td>
                            <button class="btn-sm btn-edit-student" data-id="${student._id}">Edit</button>
                        </td>
                    </tr>`;
                studentsTableBody.innerHTML += row;
            });
        } catch (error) {
            studentsTableBody.innerHTML = `<tr><td colspan="6">${error.message}</td></tr>`;
        }
    };

    // --- ADD STUDENT LOGIC ---
    addStudentForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(addStudentForm);
        const data = Object.fromEntries(formData.entries());

        try {
            const res = await fetch('/api/students', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...authHeader },
                body: JSON.stringify(data)
            });
            if (!res.ok) throw new Error((await res.json()).message);

            showNotification('Student and account created successfully!');
            addStudentForm.reset();
            displayStudents(); // Refresh the student list
        } catch (error) {
            showNotification(error.message, 'error');
        }
    });

    // =======================================================
    // --- EDIT STUDENT MODAL LOGIC ---
    // =======================================================

    // Open Modal and Populate Form
    studentsTableBody.addEventListener('click', async (e) => {
        if (e.target.classList.contains('btn-edit-student')) {
            const studentId = e.target.dataset.id;
            try {
                const res = await fetch(`/api/students/${studentId}`, { headers: authHeader });
                if (!res.ok) throw new Error('Could not fetch student details.');
                const student = await res.json();
                
                // Populate the modal form with the fetched data
                document.getElementById('edit-student-id').value = student._id;
                document.getElementById('edit-name').value = student.name;
                document.getElementById('edit-studentId').value = student.studentId;
                document.getElementById('edit-contact').value = student.contact;
                document.getElementById('edit-totalFees').value = student.totalFees;
                document.getElementById('edit-batch-select').value = student.batch ? student.batch._id : '';
                document.getElementById('edit-status').value = student.status;

                editModal.classList.add('open');
            } catch (error) {
                showNotification(error.message, 'error');
            }
        }
    });

    // Function to close the modal
    const closeModal = () => editModal.classList.remove('open');

    // Event listeners for closing the modal
    closeModalBtn.addEventListener('click', closeModal);
    editModal.addEventListener('click', (e) => {
        // Close if the outer overlay is clicked, but not the content inside
        if (e.target.classList.contains('modal-overlay')) {
            closeModal();
        }
    });

    // Handle Edit Form Submission
    editForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const studentId = document.getElementById('edit-student-id').value;
        const formData = new FormData(editForm);
        const data = Object.fromEntries(formData.entries());
        delete data.id; // remove the hidden id field from the submitted data

        try {
            const res = await fetch(`/api/students/${studentId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', ...authHeader },
                body: JSON.stringify(data)
            });
            if (!res.ok) throw new Error((await res.json()).message);
            
            showNotification('Student updated successfully!');
            closeModal();
            displayStudents(); // Refresh the list with updated data
        } catch (error) {
            showNotification(error.message, 'error');
        }
    });

    // --- Initial Page Load ---
    populateBatches();
    displayStudents();
});