document.addEventListener('DOMContentLoaded', () => {
    // --- DOM Element References ---
    const testTitleEl = document.getElementById('test-title');
    const timerEl = document.getElementById('timer');
    const questionNumberEl = document.getElementById('question-number');
    const questionTextEl = document.getElementById('question-text');
    const optionsListEl = document.getElementById('options-list');
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    const submitBtn = document.getElementById('submit-btn');

    // --- State Variables ---
    let testData = {};                  // Will hold the entire test object (questions, duration, etc.)
    let userAnswers = [];               // An array to store the index of the selected option for each question
    let currentQuestionIndex = 0;       // The index of the question currently being displayed
    let timerInterval;                  // To hold the reference to the setInterval for the timer

    /**
     * Main function to initialize and load the test.
     */
    const loadTest = async () => {
        const token = localStorage.getItem('authToken');
        if (!token) {
            // Failsafe in case the user isn't logged in
            document.body.innerHTML = `<h1>Error: Access Denied. No token provided. Please log in.</h1>`;
            return;
        }

        const urlParams = new URLSearchParams(window.location.search);
        const testId = urlParams.get('testId');
        if (!testId) {
            document.body.innerHTML = "<h1>Error: Test ID not found in URL. Please access this page from your dashboard.</h1>";
            return;
        }

        try {
            // This is the fetch call to get the test data. It now correctly includes the auth token.
            const response = await fetch(`/api/online-tests/tests/${testId}/take`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}` // This line is the critical fix
                }
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || "Could not load the test. It may not be active or you may not have permission.");
            }
            
            testData = await response.json();
            
            // Initialize the user's answer sheet with -1 (unanswered) for each question
            userAnswers = new Array(testData.questions.length).fill(-1);
            
            // Start the UI
            testTitleEl.textContent = testData.title;
            renderQuestion();
            startTimer(testData.durationMinutes);

        } catch (error) {
            // Display any errors from the fetch call
            document.body.innerHTML = `<h1>Error: ${error.message}</h1>`;
        }
    };

    /**
     * Renders the current question and its options to the screen.
     */
    const renderQuestion = () => {
        if (!testData.questions || testData.questions.length === 0) {
            questionTextEl.textContent = "This test has no questions.";
            return;
        }

        const currentQuestion = testData.questions[currentQuestionIndex];
        questionNumberEl.textContent = `Question ${currentQuestionIndex + 1} of ${testData.questions.length}`;
        questionTextEl.textContent = currentQuestion.questionText;
        
        // Clear previous options and build the new list
        optionsListEl.innerHTML = '';
        currentQuestion.options.forEach((optionText, index) => {
            const isChecked = userAnswers[currentQuestionIndex] === index ? 'checked' : '';
            const li = document.createElement('li');
            li.innerHTML = `
                <input type="radio" name="option" value="${index}" id="opt${index}" ${isChecked}>
                <label for="opt${index}">${optionText}</label>
            `;
            optionsListEl.appendChild(li);
        });

        updateNavigationButtons();
    };

    /**
     * Starts the countdown timer.
     */
    const startTimer = (durationInMinutes) => {
        let totalSeconds = durationInMinutes * 60;
        
        timerInterval = setInterval(() => {
            if (totalSeconds <= 0) {
                clearInterval(timerInterval);
                timerEl.textContent = "Time's Up!";
                submitTest(true); // Auto-submit the test
                return;
            }
            totalSeconds--;
            const minutes = Math.floor(totalSeconds / 60);
            const seconds = totalSeconds % 60;
            timerEl.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        }, 1000);
    };

    /**
     * Submits the student's answers to the backend for evaluation.
     */
    const submitTest = async (autoSubmitted = false) => {
        if (autoSubmitted) {
            alert("Time's up! Your test is being submitted automatically.");
        }

        clearInterval(timerInterval);
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting...';

        const submissionData = {
            answers: testData.questions.map((question, index) => ({
                question: question._id,
                selectedOptionIndex: userAnswers[index]
            }))
        };
        
        try {
            const token = localStorage.getItem('authToken');
            const response = await fetch(`/api/online-tests/tests/${testData._id}/submit`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}` // Also include token here
                },
                body: JSON.stringify(submissionData)
            });
            
            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.message || "There was an issue submitting your test.");
            }

            const result = await response.json();
            
            document.body.innerHTML = `
                <div class="test-container">
                    <div class="card" style="text-align: center;">
                        <h1>Test Submitted!</h1>
                        <h2>${result.message}</h2>
                        <h2 style="font-size: 48px; color: var(--primary-color); margin: 20px 0;">
                            Your Score: ${result.score} / ${result.totalMarks}
                        </h2>
                        <a href="/student-dashboard.html" class="btn-primary">Back to Dashboard</a>
                    </div>
                </div>
            `;
        } catch (error) {
            document.body.innerHTML = `<h1>Error submitting test.</h1><p>${error.message}</p>`;
        }
    };

    /**
     * Updates the navigation buttons' state.
     */
    const updateNavigationButtons = () => {
        prevBtn.disabled = currentQuestionIndex === 0;
        nextBtn.disabled = currentQuestionIndex === testData.questions.length - 1;
    };

    // --- EVENT LISTENERS ---
    optionsListEl.addEventListener('change', (e) => {
        if (e.target.name === 'option') {
            userAnswers[currentQuestionIndex] = parseInt(e.target.value, 10);
        }
    });

    nextBtn.addEventListener('click', () => {
        if (currentQuestionIndex < testData.questions.length - 1) {
            currentQuestionIndex++;
            renderQuestion();
        }
    });
    
    prevBtn.addEventListener('click', () => {
        if (currentQuestionIndex > 0) {
            currentQuestionIndex--;
            renderQuestion();
        }
    });

    submitBtn.addEventListener('click', () => {
        if (confirm("Are you sure you want to submit the test? You cannot make any more changes.")) {
            submitTest();
        }
    });

    // --- Start the entire process ---
    loadTest();
});