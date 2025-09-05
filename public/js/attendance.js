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
        window.location.href = '/index.html';
        return;
    }
    const authHeader = { 'Authorization': `Bearer ${token}` };

    // --- Elements for Marking Attendance ---
    const markBatchSelect = document.getElementById('mark-batch-select');
    const markAttendanceDateInput = document.getElementById('mark-attendance-date');
    const fetchStudentsBtn = document.getElementById('fetch-students-btn');
    const studentListCard = document.getElementById('student-list-card');
    const studentListContainer = document.getElementById('student-list-container');
    const attendanceForm = document.getElementById('attendance-form');
    const batchNameDisplay = document.getElementById('batch-name-display');
    const dateDisplay = document.getElementById('date-display');

    // --- Elements for Viewing Report ---
    const reportBatchSelect = document.getElementById('report-batch-select');
    const reportDateSelect = document.getElementById('report-date-select');
    const viewReportBtn = document.getElementById('view-report-btn');
    const reportDisplayCard = document.getElementById('report-display-card');
    const reportTitleDate = document.getElementById('report-title-date');
    const presentCountEl = document.getElementById('present-count');
    const absentCountEl = document.getElementById('absent-count');
    const presentListEl = document.getElementById('present-list');
    const absentListEl = document.getElementById('absent-list');

    // --- Common Functions ---
    // Set default dates for the input fields
    markAttendanceDateInput.valueAsDate = new Date();
    reportDateSelect.valueAsDate = new Date();

    /**
     * Fetches all batches and populates both the 'Mark' and 'Report' dropdowns.
     */
    const populateBatches = async () => {
        try {
            const res = await fetch('/api/batches', { headers: authHeader });
            if (!res.ok) throw new Error('Could not fetch batches.');
            const batches = await res.json();
            
            markBatchSelect.innerHTML = '<option value="">-- Select a Batch --</option>';
            reportBatchSelect.innerHTML = '<option value="">-- Select a Batch --</option>';
            
            batches.forEach(batch => {
                const option = document.createElement('option');
                option.value = batch._id;
                option.textContent = batch.name;
                markBatchSelect.appendChild(option.cloneNode(true)); // Clone for the second dropdown
                reportBatchSelect.appendChild(option);
            });
        } catch (error) {
            showNotification(error.message, 'error');
        }
    };

    // =======================================================
    // --- SECTION 1: LOGIC FOR MARKING ATTENDANCE
    // =======================================================

    fetchStudentsBtn.addEventListener('click', async () => {
        const batchId = markBatchSelect.value;
        const date = markAttendanceDateInput.value;

        if (!batchId || !date) {
            showNotification('Please select both a batch and a date to mark attendance.', 'error');
            return;
        }

        try {
            const response = await fetch(`/api/attendance/students?batchId=${batchId}`, { headers: authHeader });
            if (!response.ok) throw new Error('Failed to fetch student list.');
            const students = await response.json();
            
            batchNameDisplay.textContent = markBatchSelect.options[markBatchSelect.selectedIndex].text;
            dateDisplay.textContent = new Date(date).toLocaleDateString();

            renderStudentList(students);
        } catch (error) {
            showNotification(error.message, 'error');
        }
    });

    const renderStudentList = (students) => {
        studentListContainer.innerHTML = '';
        if (students.length === 0) {
            studentListContainer.innerHTML = '<p>No students found in this batch.</p>';
        } else {
            let studentHtml = students.map(student => `
                <div class="student-attendance-row">
                    <input type="checkbox" id="${student._id}" value="${student._id}" checked>
                    <label for="${student._id}">${student.name} (${student.studentId})</label>
                </div>
            `).join('');
            studentListContainer.innerHTML = studentHtml;
        }
        studentListCard.style.display = 'block';
    };

    attendanceForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const presentStudents = [];
        const absentStudents = [];
        
        studentListContainer.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
            checkbox.checked ? presentStudents.push(checkbox.value) : absentStudents.push(checkbox.value);
        });

        const attendanceData = {
            date: markAttendanceDateInput.value,
            batch: markBatchSelect.value,
            presentStudents,
            absentStudents
        };

        try {
            const response = await fetch('/api/attendance', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...authHeader },
                body: JSON.stringify(attendanceData)
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.message || 'Failed to save.');
            
            showNotification(result.message);
            studentListCard.style.display = 'none';
        } catch (error) {
            showNotification(error.message, 'error');
        }
    });

    // =======================================================
    // --- SECTION 2: LOGIC FOR VIEWING ATTENDANCE REPORT
    // =======================================================

    viewReportBtn.addEventListener('click', async () => {
        const batchId = reportBatchSelect.value;
        const date = reportDateSelect.value;
        if (!batchId || !date) {
            showNotification('Please select a batch and date to view the report.', 'error');
            return;
        }

        try {
            const response = await fetch(`/api/attendance/report?date=${date}&batchId=${batchId}`, { headers: authHeader });
            
            if (response.status === 404) {
                showNotification('No attendance record found for this date and batch.', 'error');
                reportDisplayCard.style.display = 'none';
                return;
            }
            if (!response.ok) throw new Error((await response.json()).message || 'Failed to fetch report.');

            const report = await response.json();
            displayReport(report);

        } catch (error) {
            showNotification(error.message, 'error');
        }
    });

    const displayReport = (report) => {
        reportTitleDate.textContent = new Date(report.date).toLocaleDateString('en-GB');
        
        // This is the part that was failing. It will now work because the elements exist in the HTML.
        presentCountEl.textContent = report.presentStudents.length;
        absentCountEl.textContent = report.absentStudents.length;

        presentListEl.innerHTML = report.presentStudents.length > 0 
            ? report.presentStudents.map(s => `<li>${s.name} (${s.studentId})</li>`).join('')
            : '<li>No students were present.</li>';
            
        absentListEl.innerHTML = report.absentStudents.length > 0
            ? report.absentStudents.map(s => `<li>${s.name} (${s.studentId})</li>`).join('')
            : '<li>All students were present!</li>';

        reportDisplayCard.style.display = 'block';
    };

    // --- Initial Page Load ---
    populateBatches();
});