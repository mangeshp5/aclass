document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('authToken');
    const batchNameTitle = document.getElementById('batch-name-title');
    const timetableContainer = document.getElementById('timetable-container');
    const logoutBtn = document.getElementById('logout-btn');

    // --- Authentication Check ---
    // First, ensure the user is logged in and is a valid student.
    if (!token) {
        window.location.href = '/index.html';
        return;
    }
    const decodedToken = jwt_decode(token);
    if (decodedToken.role !== 'student' || !decodedToken.profileId) {
        localStorage.removeItem('authToken'); // Clean up invalid state
        window.location.href = '/index.html';
        return;
    }

    /**
     * Fetches the logged-in student's specific batch details and triggers the rendering.
     * This now uses the secure, student-only API endpoint.
     */
    const loadTimetableData = async () => {
        try {
            // Call the new, student-specific API endpoint. This is more secure and efficient.
            const response = await fetch('/api/batches/student/my-batch', {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!response.ok) {
                const errorData = await response.json();
                // This will handle specific messages from the backend, like "You are not currently assigned to a batch."
                throw new Error(errorData.message || 'Could not fetch your schedule data.');
            }

            const batchData = await response.json();

            // Check if data was actually returned before trying to render
            if (batchData) {
                batchNameTitle.textContent = `Timetable for: ${batchData.name}`;
                renderTimetable(batchData);
            } else {
                // This is a fallback, though the backend should handle this case.
                throw new Error("Batch details could not be found.");
            }

        } catch (error) {
            batchNameTitle.textContent = "Timetable Not Available";
            timetableContainer.innerHTML = `<p style="text-align:center; color:var(--text-light);">${error.message}</p>`;
        }
    };

    /**
     * Renders a modern, grid-based timetable from the batch schedule data.
     * @param {object} batch - The fully populated batch object from the API.
     */
    const renderTimetable = (batch) => {
        if (!batch || !batch.schedule || batch.schedule.length === 0) {
            timetableContainer.innerHTML = '<p style="text-align:center;">No schedule has been set for this batch yet.</p>';
            return;
        }

        const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        
        // 1. Identify all unique time slots from the schedule and sort them chronologically.
        const timeSlots = [...new Set(batch.schedule.map(s => `${s.startTime}-${s.endTime}`))]
            .sort((a, b) => a.split('-')[0].localeCompare(b.split('-')[0]));

        let html = '<div class="timetable-grid">';
        
        // 2. Create the Header Row (Time + Days).
        html += '<div class="timetable-header">Time</div>';
        daysOfWeek.forEach(day => {
            html += `<div class="timetable-header">${day}</div>`;
        });

        // 3. Create a row for each unique time slot.
        timeSlots.forEach(slot => {
            const [startTime, endTime] = slot.split('-');
            
            // Add the time column header for this row.
            html += `<div class="timetable-time">${startTime} - ${endTime}</div>`;

            // For each day in this time slot row...
            daysOfWeek.forEach(day => {
                // Find if there's a class scheduled for this exact day and time.
                const classInfo = batch.schedule.find(s => 
                    s.days.includes(day) && 
                    s.startTime === startTime && 
                    s.endTime === endTime
                );

                html += '<div class="timetable-slot">';
                if (classInfo) {
                    // If a class is found, render the class card with details.
                    html += `
                        <div class="class-entry-card">
                            <h4>${classInfo.subject}</h4>
                            <p>
                                <img src="https://api.iconify.design/ic:round-person-outline.svg?color=white" width="14" alt="teacher icon">
                                ${classInfo.teacher ? classInfo.teacher.name : 'N/A'}
                            </p>
                        </div>
                    `;
                }
                // If no class is found, the slot remains empty.
                html += '</div>'; // Close timetable-slot
            });
        });

        html += '</div>'; // Close timetable-grid
        timetableContainer.innerHTML = html;
    };


    // --- Logout Logic ---
    logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('authToken');
        window.location.href = '/index.html';
    });


    // --- Initial Load ---
    loadTimetableData();
});