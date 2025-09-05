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
        toast.addEventListener('transitionend', () => { toast.remove(); });
    }, 4000);
}

document.addEventListener('DOMContentLoaded', () => {
    // --- DOM Elements ---
    const createExamForm = document.getElementById('create-exam-form');
    const batchSelect = document.getElementById('batch-select');
    const examSelect = document.getElementById('exam-select');
    const resultsEntryCard = document.getElementById('results-entry-card');
    const resultsTableBody = document.getElementById('results-table-body');
    const resultsForm = document.getElementById('results-form');
    const resultsCardTitle = document.getElementById('results-card-title');

    let currentExamData = {}; // To store data of the selected exam

    // --- Populate Dropdowns ---
    const populateBatches = async () => {
        try {
            const res = await fetch('/api/batches');
            const batches = await res.json();
            batchSelect.innerHTML = '<option value="">-- Select Batch --</option>';
            batches.forEach(b => {
                batchSelect.innerHTML += `<option value="${b._id}">${b.name}</option>`;
            });
        } catch (error) {
            console.error('Failed to load batches:', error);
        }
    };

    const populateExams = async () => {
        try {
            const res = await fetch('/api/exams');
            const exams = await res.json();
            examSelect.innerHTML = '<option value="">-- Select an Exam to Enter/View Marks --</option>';
            exams.forEach(e => {
                examSelect.innerHTML += `<option value="${e._id}">${e.name} - ${e.batch.name} (${new Date(e.date).toLocaleDateString()})</option>`;
            });
        } catch (error) {
            console.error('Failed to load exams:', error);
        }
    };

    // --- Event Listeners ---
    createExamForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(createExamForm);
        const data = Object.fromEntries(formData.entries());
        try {
            const res = await fetch('/api/exams', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            if (!res.ok) throw new Error('Failed to create exam.');
            showNotification('Exam created successfully!');
            createExamForm.reset();
            populateExams(); // Refresh exam list
        } catch (error) {
            showNotification(error.message, 'error');
        }
    });

    examSelect.addEventListener('change', async () => {
        const examId = examSelect.value;
        if (!examId) {
            resultsEntryCard.style.display = 'none';
            return;
        }

        try {
            const res = await fetch(`/api/results/students-for-exam?examId=${examId}`);
            if (!res.ok) throw new Error('Could not fetch student data for this exam.');
            
            const { exam, studentsWithResults } = await res.json();
            currentExamData = exam; // Store exam details
            renderResultsTable(studentsWithResults);
        } catch (error) {
            showNotification(error.message, 'error');
        }
    });

    resultsForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const results = [];
        const rows = resultsTableBody.querySelectorAll('tr');

        rows.forEach(row => {
            const studentId = row.dataset.studentId;
            const marksInput = row.querySelector('input[name="marksObtained"]');
            results.push({
                studentId: studentId,
                marksObtained: marksInput.value || 0 // Default to 0 if empty
            });
        });

        const dataToSave = {
            examId: currentExamData._id,
            batchId: currentExamData.batch,
            results: results
        };

        try {
            const res = await fetch('/api/results', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(dataToSave)
            });
            if (!res.ok) throw new Error('Failed to save results.');
            showNotification('Results saved successfully!');
        } catch (error) {
            showNotification(error.message, 'error');
        }
    });

    // --- Helper Functions ---
    const renderResultsTable = (students) => {
        resultsCardTitle.textContent = `Enter Results for ${currentExamData.name} (Total Marks: ${currentExamData.totalMarks})`;
        resultsTableBody.innerHTML = '';
        if (students.length === 0) {
            resultsTableBody.innerHTML = '<tr><td colspan="3">No students in this batch.</td></tr>';
        } else {
            students.forEach(s => {
                resultsTableBody.innerHTML += `
                    <tr data-student-id="${s._id}">
                        <td>${s.studentId}</td>
                        <td>${s.name}</td>
                        <td>
                            <input type="number" name="marksObtained" class="marks-input" value="${s.marksObtained}" placeholder="Enter marks" min="0" max="${currentExamData.totalMarks}">
                        </td>
                    </tr>
                `;
            });
        }
        resultsEntryCard.style.display = 'block';
    };

    // --- Initial Load ---
    populateBatches();
    populateExams();
});