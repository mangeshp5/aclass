document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('authToken');
    const testHistoryContainer = document.getElementById('test-history-container');
    const logoutBtn = document.getElementById('logout-btn');

    if (!token) {
        window.location.href = '/index.html';
        return;
    }

    /**
     * Fetches and renders the student's test history.
     */
    const loadTestHistory = async () => {
        testHistoryContainer.innerHTML = '<p>Loading your test history...</p>';
        try {
            const response = await fetch('/api/student-dashboard/test-history', {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            const contentType = response.headers.get("content-type");
            if (contentType && contentType.indexOf("application/json") !== -1) {
                const data = await response.json();
                if (!response.ok) {
                    throw new Error(data.message || 'An error occurred.');
                }
                renderSubmissions(data);
            } else {
                const errorText = await response.text();
                throw new Error('Authentication failed or server error. Server response was not valid JSON.');
            }

        } catch (error) {
            testHistoryContainer.innerHTML = `<div class="card"><p style="color: var(--red); font-weight: 600;">Error:</p><p>${error.message}</p></div>`;
        }
    };

    /**
     * Renders the submission data into interactive accordion cards.
     * This function contains the definitive fix.
     */
    const renderSubmissions = (submissions) => {
        // Handle the case where there are no submissions
        if (!submissions || submissions.length === 0) {
            testHistoryContainer.innerHTML = '<div class="card" style="text-align:center;"><p>You have not completed any tests yet.</p></div>';
            return;
        }

        // ======================================================================
        // DEFINITIVE FIX: Build the complete HTML string using Array.map() and .join()
        // This is a more reliable way to generate HTML from an array.
        // ======================================================================
        const submissionsHtml = submissions.map((sub, index) => {
            // Failsafe in case a test was deleted after submission
            if (!sub.test) {
                return ''; // Skip rendering this card
            }

            // Create a map of questionId -> selectedOptionIndex for easy lookup
            const answerMap = new Map();
            if (sub.answers) {
                sub.answers.forEach(ans => {
                    const qId = ans.question ? (ans.question._id || ans.question).toString() : null;
                    if(qId) answerMap.set(qId, ans.selectedOptionIndex);
                });
            }

            return `
                <div class="test-report-card" data-index="${index}">
                    <div class="test-report-header">
                        <div>
                            <h3>${sub.test.title}</h3>
                            <span>Subject: ${sub.test.subject} | Submitted on: ${new Date(sub.submittedAt).toLocaleDateString()}</span>
                        </div>
                        <div class="score">Score: ${sub.score} / ${sub.test.totalMarks}</div>
                    </div>
                    <div class="test-report-details">
                        ${sub.test.questions ? sub.test.questions.map((q, qIndex) => {
                            const studentAnswerIndex = answerMap.get(q._id.toString());
                            const isAnswered = studentAnswerIndex !== undefined && studentAnswerIndex !== -1;

                            return `
                                <div class="question-review-block">
                                    <p>Q${qIndex + 1}: ${q.questionText}</p>
                                    <ul>
                                        ${q.options.map((opt, optIndex) => {
                                            let className = 'review-option';
                                            const isCorrectAnswer = optIndex === q.correctOptionIndex;
                                            const isStudentChoice = optIndex === studentAnswerIndex;

                                            if (isCorrectAnswer) {
                                                className += ' correct-answer'; // Always highlight the correct answer in green
                                            }
                                            if (isStudentChoice && !isCorrectAnswer) {
                                                className += ' wrong-answer'; // Highlight the student's *wrong* choice in red
                                            }
                                            
                                            return `<li class="${className}">${opt}</li>`;
                                        }).join('')}
                                    </ul>
                                    <div style="margin-top: 10px; font-style: italic; font-size: 14px;">
                                        Your Answer: ${isAnswered ? q.options[studentAnswerIndex] : 'Not Answered'}
                                    </div>
                                </div>
                            `;
                        }).join('') : '<p>Question details for this test are unavailable.</p>'}
                    </div>
                </div>
            `;
        }).join('');
        
        // Replace the container's content with the fully generated HTML
        testHistoryContainer.innerHTML = submissionsHtml;
    };

    // Event delegation for accordion functionality
    testHistoryContainer.addEventListener('click', (e) => {
        const header = e.target.closest('.test-report-header');
        if (header) {
            const card = header.closest('.test-report-card');
            card.classList.toggle('open');
        }
    });

    // Logout button functionality
    logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('authToken');
        window.location.href = '/index.html';
    });

    // --- Initial Load ---
    loadTestHistory();
});