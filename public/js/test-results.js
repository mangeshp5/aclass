document.addEventListener('DOMContentLoaded', () => {
    const testSelect = document.getElementById('test-select');
    const resultsDisplayCard = document.getElementById('results-display-card');
    const resultsTitle = document.getElementById('results-title');
    const resultsTableBody = document.getElementById('results-table-body');
    const token = localStorage.getItem('authToken'); // Needed for authenticated requests

    /**
     * Fetches all created online tests and populates the dropdown.
     */
    const populateTests = async () => {
        try {
            const response = await fetch('/api/online-tests/tests', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!response.ok) throw new Error('Could not fetch tests.');
            
            const tests = await response.json();
            tests.forEach(test => {
                const option = document.createElement('option');
                option.value = test._id;
                option.textContent = `${test.title} - (${test.batch.name})`;
                testSelect.appendChild(option);
            });
        } catch (error) {
            console.error('Error populating tests:', error);
            alert(error.message);
        }
    };

    /**
     * Fetches and displays the results for the selected test.
     */
    const loadResults = async (testId) => {
        if (!testId) {
            resultsDisplayCard.style.display = 'none';
            return;
        }

        try {
            const response = await fetch(`/api/online-tests/tests/${testId}/results`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!response.ok) throw new Error('Could not fetch results for this test.');

            const submissions = await response.json();
            renderResults(submissions);
            resultsDisplayCard.style.display = 'block';

        } catch (error) {
            console.error('Error loading results:', error);
            alert(error.message);
        }
    };

    /**
     * Renders the submission data into the results table.
     */
    const renderResults = (submissions) => {
        if (submissions.length === 0) {
            resultsTitle.textContent = 'Test Results (No submissions yet)';
            resultsTableBody.innerHTML = '<tr><td colspan="6" style="text-align:center;">No students have submitted this test yet.</td></tr>';
            return;
        }

        // Use the test title from the first submission's populated data
        resultsTitle.textContent = `Test Results for "${submissions[0].test.title}"`;
        
        let tableHtml = '';
        submissions.forEach((sub, index) => {
            tableHtml += `
                <tr>
                    <td>${index + 1}</td>
                    <td>${sub.student ? sub.student.studentId : 'N/A'}</td>
                    <td>${sub.student ? sub.student.name : 'Deleted Student'}</td>
                    <td><strong>${sub.score} / ${sub.test.totalMarks}</strong></td>
                    <td><span class="status ${sub.status}">${sub.status}</span></td>
                    <td>${new Date(sub.submittedAt).toLocaleString()}</td>
                </tr>
            `;
        });
        resultsTableBody.innerHTML = tableHtml;
    };

    // --- Event Listener ---
    testSelect.addEventListener('change', () => {
        loadResults(testSelect.value);
    });


    // --- Initial Load ---
    populateTests();
});