/**
 * Reusable Notification Function
 * Displays a toast notification at the top-right of the screen.
 * @param {string} message - The message to display.
 * @param {string} [type='success'] - The type of notification ('success' or 'error').
 */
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
        toast.addEventListener('transitionend', () => {
            if (toast.parentElement) {
                toast.remove();
            }
        });
    }, 4000);
}


document.addEventListener('DOMContentLoaded', () => {
    // --- DOM Element References ---
    const generateFormsBtn = document.getElementById('generate-forms-btn');
    const questionFormsContainer = document.getElementById('question-forms-container');
    const bulkAddQuestionsForm = document.getElementById('bulk-add-questions-form');
    const subjectInputForBulk = document.getElementById('subject-input');
    const numQuestionsInput = document.getElementById('num-questions-input');
    
    const createTestForm = document.getElementById('create-test-form');
    const batchSelect = document.getElementById('batch-select');
    const subjectFilter = document.getElementById('test-subject-filter');
    const questionSelectionArea = document.getElementById('question-selection-area');

    let availableQuestions = []; // Stores currently loaded questions for test creation

    // --- Authentication ---
    // Get the auth token. All API calls on this admin page need it.
    const token = localStorage.getItem('authToken');
    if (!token) {
        alert('Authentication error. You are not logged in. Redirecting to login page.');
        window.location.href = '/index.html';
        return;
    }
    // Create a reusable header object for authenticated requests.
    const authHeader = { 'Authorization': `Bearer ${token}` };


    // =================================================================
    // SECTION 1: EVENT LISTENERS FOR BULK QUESTION ADDITION
    // =================================================================

    generateFormsBtn.addEventListener('click', () => {
        const numQuestions = numQuestionsInput.value;
        const subject = subjectInputForBulk.value;
        if (!subject.trim() || !numQuestions || numQuestions < 1) {
            showNotification('Please enter a valid subject and number of questions.', 'error');
            return;
        }
        generateQuestionForms(parseInt(numQuestions));
    });

    bulkAddQuestionsForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const questionsData = [];
        const subject = subjectInputForBulk.value.trim();
        const questionBlocks = bulkAddQuestionsForm.querySelectorAll('.question-form-block');
        
        for (const block of questionBlocks) {
            const questionText = block.querySelector('textarea[name="questionText"]').value.trim();
            const options = Array.from(block.querySelectorAll('input[name="option"]')).map(input => input.value.trim());
            const correctOptionIndex = block.querySelector('select[name="correctOptionIndex"]').value;
            const marks = block.querySelector('input[name="marks"]').value;
            if (!questionText || options.some(opt => !opt) || correctOptionIndex === "") {
                showNotification('Please fill out all fields for every question.', 'error');
                return;
            }
            questionsData.push({ subject, questionText, options, correctOptionIndex, marks });
        }
        
        try {
            const res = await fetch('/api/online-tests/questions/bulk', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...authHeader },
                body: JSON.stringify({ questions: questionsData })
            });
            if (!res.ok) throw new Error((await res.json()).message || 'Server responded with an error.');
            const result = await res.json();
            showNotification(result.message);
            bulkAddQuestionsForm.style.display = 'none';
            questionFormsContainer.innerHTML = '';
            numQuestionsInput.value = '';
        } catch (error) {
            showNotification(error.message, 'error');
        }
    });

    // =================================================================
    // SECTION 2: EVENT LISTENERS FOR TEST CREATION
    // =================================================================

    subjectFilter.addEventListener('keyup', (e) => {
        clearTimeout(subjectFilter.timer);
        subjectFilter.timer = setTimeout(() => {
            const subject = e.target.value.trim();
            if (subject.length > 2) {
                loadQuestions(subject);
            }
        }, 500);
    });
    
    createTestForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(createTestForm);
        const selectedQuestionIds = formData.getAll('questions');

        if (selectedQuestionIds.length === 0) {
            showNotification('You must select at least one question for the test.', 'error');
            return;
        }

        const totalMarks = availableQuestions
            .filter(q => selectedQuestionIds.includes(q._id))
            .reduce((sum, q) => sum + (q.marks || 0), 0);

        const data = {
            title: formData.get('title'),
            batch: formData.get('batch'),
            subject: subjectFilter.value.trim(),
            durationMinutes: formData.get('durationMinutes'),
            scheduledFor: formData.get('scheduledFor'),
            questions: selectedQuestionIds,
            totalMarks: totalMarks,
            isActive: true
        };
        
        try {
            const res = await fetch('/api/online-tests/tests', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...authHeader },
                body: JSON.stringify(data)
            });
            if (!res.ok) throw new Error((await res.json()).message || 'Failed to create test.');
            showNotification('Test created successfully!');
            createTestForm.reset();
            questionSelectionArea.innerHTML = '<h4>Select Questions:</h4><p><i>Enter a subject above to load questions.</i></p>';
        } catch (error) {
            showNotification(error.message, 'error');
        }
    });

    // =================================================================
    // SECTION 3: HELPER FUNCTIONS
    // =================================================================

    const generateQuestionForms = (count) => {
        questionFormsContainer.innerHTML = '';
        for (let i = 1; i <= count; i++) {
            const formBlockHTML = `
                <div class="question-form-block">
                    <h4>Question ${i}</h4>
                    <div class="basic-form">
                        <textarea name="questionText" placeholder="Question ${i} Text" required class="full-width"></textarea>
                        <div class="options-grid full-width">
                            <input type="text" name="option" placeholder="Option 1" required>
                            <input type="text" name="option" placeholder="Option 2" required>
                            <input type="text" name="option" placeholder="Option 3" required>
                            <input type="text" name="option" placeholder="Option 4" required>
                        </div>
                        <select name="correctOptionIndex" required>
                            <option value="">-- Correct Answer --</option>
                            <option value="0">Option 1</option><option value="1">Option 2</option><option value="2">Option 3</option><option value="3">Option 4</option>
                        </select>
                        <input type="number" name="marks" value="4" min="1" required>
                    </div>
                </div>`;
            questionFormsContainer.innerHTML += formBlockHTML;
        }
        bulkAddQuestionsForm.style.display = 'block';
    };

    const populateBatches = async () => {
        try {
            const res = await fetch('/api/batches', { headers: authHeader });
            if (!res.ok) throw new Error('Could not fetch batches.');
            const batches = await res.json();
            batchSelect.innerHTML = '<option value="">-- Select Batch --</option>';
            batches.forEach(b => {
                batchSelect.innerHTML += `<option value="${b._id}">${b.name}</option>`;
            });
        } catch (error) {
            showNotification('Could not load batches from server.', 'error');
        }
    };

    const loadQuestions = async (subject) => {
        try {
            const res = await fetch(`/api/online-tests/questions?subject=${subject}`, { headers: authHeader });
            if (!res.ok) throw new Error('Could not load questions for this subject.');
            
            const questions = await res.json();
            availableQuestions = questions;
            
            questionSelectionArea.innerHTML = '<h4>Select Questions:</h4>';
            if (questions.length > 0) {
                questions.forEach(q => {
                    questionSelectionArea.innerHTML += `
                        <div class="checkbox-item">
                            <input type="checkbox" name="questions" value="${q._id}" id="${q._id}">
                            <label for="${q._id}">${q.questionText} (${q.marks} marks)</label>
                        </div>`;
                });
            } else {
                questionSelectionArea.innerHTML += '<p>No questions found for this subject.</p>';
            }
        } catch (error) {
            console.error('Failed to load questions:', error);
            questionSelectionArea.innerHTML = `<p style="color:red;">${error.message}</p>`;
        }
    };

    // --- Initial Page Load ---
    populateBatches();
});