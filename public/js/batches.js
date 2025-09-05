// A reusable function for showing notifications on the page
function showNotification(message, type = 'success') {
    const container = document.getElementById('notification-container');
    if (!container) {
        console.error('Notification container not found on this page.');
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
        alert('You are not authenticated. Redirecting to login.');
        window.location.href = '/index.html';
        return;
    }
    const authHeader = { 'Authorization': `Bearer ${token}` };

    // --- DOM Element References ---
    // For Adding Batches
    const addBatchForm = document.getElementById('add-batch-form');
    const addScheduleRowsContainer = document.getElementById('schedule-rows-container');
    const addScheduleRowBtn = document.getElementById('add-schedule-row-btn');
    const batchesListContainer = document.getElementById('batches-list-container');
    
    // For Editing Batches
    const editModal = document.getElementById('edit-batch-modal');
    const editForm = document.getElementById('edit-batch-form');
    const editScheduleRowsContainer = document.getElementById('edit-schedule-rows-container');
    const editAddScheduleRowBtn = document.getElementById('edit-add-schedule-row-btn');
    const closeModalBtn = editModal.querySelector('.modal-close-btn');

    let teachers = []; // Cache teachers list

    /**
     * Fetches the list of all teachers to populate dropdowns.
     */
    const fetchTeachers = async () => {
        try {
            const res = await fetch('/api/teachers', { headers: authHeader });
            if (!res.ok) throw new Error('Could not load teachers list.');
            teachers = await res.json();
        } catch (error) {
            showNotification(error.message, 'error');
        }
    };

    /**
     * Creates a schedule row for either the 'Add' or 'Edit' form.
     * @param {HTMLElement} container - The container to append the row to.
     * @param {object} [data={}] - Optional data to pre-fill the row (for editing).
     */
    const createScheduleRow = (container, data = {}) => {
        const rowId = data._id || Date.now(); // Use existing ID for data, or new timestamp for new row
        const row = document.createElement('div');
        row.className = 'schedule-row';
        row.id = `row_${rowId}`;
        
        const teacherOptions = teachers.map(t => {
            // Check if the current teacher in the loop is the one for this schedule item
            const isSelected = data.teacher && (data.teacher._id === t._id || data.teacher === t._id);
            return `<option value="${t._id}" ${isSelected ? 'selected' : ''}>${t.name}</option>`;
        }).join('');

        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        const daysCheckboxes = days.map(day => {
            const isChecked = data.days && data.days.includes(day);
            return `<label><input type="checkbox" name="days_${rowId}" value="${day}" ${isChecked ? 'checked' : ''}> ${day.charAt(0)}</label>`;
        }).join('');

        row.innerHTML = `
            <div><label>Subject</label><input type="text" name="subject_${rowId}" value="${data.subject || ''}" placeholder="e.g., Physics" required></div>
            <div><label>Teacher</label><select name="teacher_${rowId}" required><option value="">Select...</option>${teacherOptions}</select></div>
            <div><label>Start Time</label><input type="time" name="startTime_${rowId}" value="${data.startTime || ''}" required></div>
            <div><label>End Time</label><input type="time" name="endTime_${rowId}" value="${data.endTime || ''}" required></div>
            <div class="days-checkbox-group">${daysCheckboxes}</div>
            <button type="button" class="btn-remove-row" title="Remove Subject Row">✖</button>
        `;
        container.appendChild(row);
    };

    // --- Event Listeners for Dynamic Rows ---
    addScheduleRowBtn.addEventListener('click', () => createScheduleRow(addScheduleRowsContainer));
    editAddScheduleRowBtn.addEventListener('click', () => createScheduleRow(editScheduleRowsContainer));
    
    document.body.addEventListener('click', (e) => {
        if(e.target.classList.contains('btn-remove-row')) {
            e.target.closest('.schedule-row').remove();
        }
    });

    // --- ADD BATCH LOGIC ---
    addBatchForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const batchName = document.getElementById('batch-name').value;
        const scheduleRows = addScheduleRowsContainer.querySelectorAll('.schedule-row');
        const schedule = [];

        scheduleRows.forEach(row => {
            const rowId = row.id.split('_')[1];
            const days = Array.from(row.querySelectorAll(`input[name="days_${rowId}"]:checked`)).map(cb => cb.value);
            if (days.length > 0) {
                schedule.push({
                    subject: row.querySelector(`input[name="subject_${rowId}"]`).value,
                    teacher: row.querySelector(`select[name="teacher_${rowId}"]`).value,
                    startTime: row.querySelector(`input[name="startTime_${rowId}"]`).value,
                    endTime: row.querySelector(`input[name="endTime_${rowId}"]`).value,
                    days: days
                });
            }
        });

        if (schedule.length === 0) {
            showNotification('Please add at least one subject to the schedule and select its days.', 'error');
            return;
        }

        try {
            const res = await fetch('/api/batches', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...authHeader },
                body: JSON.stringify({ name: batchName, schedule })
            });
            if (!res.ok) throw new Error((await res.json()).message);
            showNotification('Batch created successfully!');
            addBatchForm.reset();
            addScheduleRowsContainer.innerHTML = '';
            createScheduleRow(addScheduleRowsContainer);
            displayBatches();
        } catch (error) { 
            showNotification(error.message, 'error'); 
        }
    });

    // --- EDIT BATCH MODAL LOGIC ---
    batchesListContainer.addEventListener('click', async (e) => {
        if (e.target.classList.contains('btn-edit-batch')) {
            const batchId = e.target.dataset.id;
            try {
                const res = await fetch(`/api/batches/${batchId}`, { headers: authHeader });
                if (!res.ok) throw new Error('Could not fetch batch details.');
                const batch = await res.json();
                
                document.getElementById('edit-batch-id').value = batch._id;
                document.getElementById('edit-batch-name').value = batch.name;
                
                editScheduleRowsContainer.innerHTML = '';
                if (batch.schedule && batch.schedule.length > 0) {
                    batch.schedule.forEach(item => createScheduleRow(editScheduleRowsContainer, item));
                } else {
                    createScheduleRow(editScheduleRowsContainer); // Add one empty row if schedule is empty
                }

                editModal.classList.add('open');
            } catch (error) { showNotification(error.message, 'error'); }
        }
    });

    const closeModal = () => editModal.classList.remove('open');
    closeModalBtn.addEventListener('click', closeModal);
    editModal.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal-overlay')) closeModal();
    });

    editForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const batchId = document.getElementById('edit-batch-id').value;
        const batchName = document.getElementById('edit-batch-name').value;
        const scheduleRows = editScheduleRowsContainer.querySelectorAll('.schedule-row');
        const schedule = [];

        scheduleRows.forEach(row => {
            const rowId = row.id.split('_')[1];
            const days = Array.from(row.querySelectorAll(`input[name="days_${rowId}"]:checked`)).map(cb => cb.value);
            if (days.length > 0) {
                schedule.push({
                    subject: row.querySelector(`input[name="subject_${rowId}"]`).value,
                    teacher: row.querySelector(`select[name="teacher_${rowId}"]`).value,
                    startTime: row.querySelector(`input[name="startTime_${rowId}"]`).value,
                    endTime: row.querySelector(`input[name="endTime_${rowId}"]`).value,
                    days: days
                });
            }
        });

        if (schedule.length === 0) {
            showNotification('A batch must have at least one scheduled class.', 'error');
            return;
        }

        try {
            const res = await fetch(`/api/batches/${batchId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', ...authHeader },
                body: JSON.stringify({ name: batchName, schedule })
            });
            if (!res.ok) throw new Error((await res.json()).message);
            
            showNotification('Batch updated successfully!');
            closeModal();
            displayBatches();
        } catch (error) { showNotification(error.message, 'error'); }
    });


    // --- DISPLAY BATCHES LOGIC ---
    const displayBatches = async () => {
        batchesListContainer.innerHTML = '<p>Loading batches...</p>';
        try {
            const res = await fetch('/api/batches', { headers: authHeader });
            if (!res.ok) throw new Error((await res.json()).message || 'Could not fetch batches.');
            const batches = await res.json();

            if (batches.length === 0) {
                batchesListContainer.innerHTML = '<p>No batches have been created yet.</p>';
                return;
            }

            batchesListContainer.innerHTML = batches.map(batch => `
                <div class="batch-list-item">
                    <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border-color); padding-bottom: 10px; margin-bottom: 10px;">
                        <h3>${batch.name} <span class="status ${batch.status}">${batch.status}</span></h3>
                        <button class="btn-primary btn-sm btn-edit-batch" data-id="${batch._id}">Edit</button>
                    </div>
                    <table class="data-table">
                        <thead><tr><th>Subject</th><th>Teacher</th><th>Time</th><th>Days</th></tr></thead>
                        <tbody>
                            ${batch.schedule.map(s => `
                                <tr>
                                    <td>${s.subject}</td>
                                    <td>${s.teacher ? s.teacher.name : 'N/A'}</td>
                                    <td>${s.startTime} - ${s.endTime}</td>
                                    <td>${s.days.join(', ')}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `).join('');
        } catch (error) {
            batchesListContainer.innerHTML = `<p style="color:red;">${error.message}</p>`;
        }
    };

    // --- Initial Page Load ---
    fetchTeachers().then(() => {
        createScheduleRow(addScheduleRowsContainer);
    });
    displayBatches();
});