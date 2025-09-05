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
    // --- 1. AUTHENTICATION & SETUP ---
    const token = localStorage.getItem('authToken');
    if (!token) { window.location.href = '/index.html'; return; }
    try {
        const decoded = jwt_decode(token);
        if (Date.now() >= decoded.exp * 1000) throw new Error('Your session has expired.');
    } catch (e) {
        localStorage.removeItem('authToken');
        alert(e.message || "Invalid session. Please log in again.");
        window.location.href = '/index.html';
        return;
    }
    const authHeader = { 'Authorization': `Bearer ${token}` };

    // --- 2. DOM ELEMENT REFERENCES ---
    const welcomeMessage = document.getElementById('welcome-message');
    const userAvatar = document.getElementById('user-avatar');
    const userName = document.getElementById('user-name');
    const logoutBtn = document.getElementById('logout-btn');
    const batchNameEl = document.getElementById('batch-name');
    const batchSubjectEl = document.getElementById('batch-subject');
    const attendancePercentageEl = document.getElementById('attendance-percentage');
    const attendanceDetailsEl = document.getElementById('attendance-details');
    const pendingFeesEl = document.getElementById('pending-fees');
    const feeDetailsEl = document.getElementById('fee-details');
    const testsContainer = document.getElementById('my-tests-container');
    const feesTableBody = document.getElementById('fees-table-body');
    const notificationBell = document.getElementById('notification-bell');
    const notificationCount = document.getElementById('notification-count');
    const notificationPanel = document.getElementById('notification-panel');
    const notificationList = document.getElementById('notification-list');
    const closePanelBtn = document.getElementById('close-panel-btn');
    const amountForm = document.getElementById('amount-form');
    const amountToPayInput = document.getElementById('amount-to-pay');
    const generateQrBtn = amountForm.querySelector('button');
    const paymentDetailsSection = document.getElementById('payment-details-section');
    const qrCodeCanvas = document.getElementById('qr-code-canvas');
    const upiIdDisplay = document.getElementById('upi-id-display');
    const proofForm = document.getElementById('payment-proof-form');
    const qrAmount = document.getElementById('qr-amount');
    
    let upiDetails = {};

    // --- 3. HELPER & RENDERING FUNCTIONS ---
 const loadDashboardData = async () => {
        try {
            const response = await fetch('/api/student-dashboard', { headers: authHeader });
            if (!response.ok) throw new Error((await response.json()).message);
            const data = await response.json();
            populateDashboard(data);
        } catch (error) {
            document.querySelector('.page-content').innerHTML = `<div class="card"><h2>Could not load dashboard</h2><p style="color:red;">${error.message}</p></div>`;
        }
    };

 

    const populateDashboard = (data) => {
        welcomeMessage.textContent = `Welcome, ${data.studentDetails.name}!`;
        userName.textContent = data.studentDetails.name;
        userAvatar.textContent = data.studentDetails.name.charAt(0).toUpperCase();

        if (data.message) {
            testsContainer.innerHTML = `<div class="card"><p>${data.message}</p></div>`;
            return;
        }

        batchNameEl.textContent = data.studentDetails.batch.name;
        batchSubjectEl.textContent = `Subject: ${data.studentDetails.batch.subject || 'N/A'}`;
        attendancePercentageEl.textContent = `${data.attendanceDetails.percentage}%`;
        attendanceDetailsEl.textContent = `${data.attendanceDetails.present} of ${data.attendanceDetails.total} classes attended`;
        pendingFeesEl.textContent = `₹${data.feeStatus.pending.toLocaleString('en-IN')}`;
        feeDetailsEl.textContent = `Total: ₹${data.feeStatus.totalFees.toLocaleString('en-IN')}`;
        
        if (data.feeHistory && data.feeHistory.length > 0) {
            feesTableBody.innerHTML = data.feeHistory.map(fee => `
                <tr>
                    <td>${new Date(fee.paymentDate).toLocaleDateString()}</td>
                    <td>₹${fee.amount.toLocaleString('en-IN')}</td>
                    <td>${fee.receiptNumber}</td>
                </tr>
            `).join('');
        } else {
            feesTableBody.innerHTML = '<tr><td colspan="3" style="text-align:center;">No payment history found.</td></tr>';
        }

        renderTestDashboard(data.onlineTests);
    };

    const renderTestDashboard = (testsWithStatus) => {
        const now = new Date();
        const activeTests = [], upcomingTests = [], completedTests = [];

        if (testsWithStatus && testsWithStatus.length > 0) {
            testsWithStatus.forEach(test => {
                const scheduledTime = new Date(test.scheduledFor);
                if (test.submissionStatus === 'completed') completedTests.push(test);
                else if (now >= scheduledTime) activeTests.push(test);
                else upcomingTests.push(test);
            });
        }

        let testsHtml = '';
        testsHtml += '<div class="test-category"><h3>Active / Ongoing Tests</h3>';
        if (activeTests.length > 0) {
            activeTests.forEach(test => testsHtml += createTestItem(test, 'active'));
        } else { testsHtml += '<p>No tests are currently active.</p>'; }
        testsHtml += '</div>';

        testsHtml += '<div class="test-category"><h3>Upcoming Tests</h3>';
        if (upcomingTests.length > 0) {
            upcomingTests.forEach(test => testsHtml += createTestItem(test, 'upcoming'));
        } else { testsHtml += '<p>No upcoming tests are scheduled.</p>'; }
        testsHtml += '</div>';
        
        testsHtml += '<div class="test-category"><h3>Completed Tests</h3>';
        if (completedTests.length > 0) {
            completedTests.forEach(test => testsHtml += createTestItem(test, 'completed'));
        } else { testsHtml += '<p>You have not completed any tests yet.</p>'; }
        testsHtml += '<a href="/my-tests.html" class="btn-primary btn-secondary" style="margin-top:10px;">View Full Test History</a>';
        testsHtml += '</div>';

        testsContainer.innerHTML = testsHtml;
        startCountdownTimers();
    };
    

    const createTestItem = (test, type) => {
        let actionButton = '';
        let infoLine = `<p>Subject: ${test.subject}</p>`;
        const scheduledTime = new Date(test.scheduledFor);
        if (type === 'active') {
            actionButton = `<a href="/take-test.html?testId=${test._id}" class="btn-primary">Start Test</a>`;
        } else if (type === 'upcoming') {
            infoLine = `<p>Subject: ${test.subject} | Scheduled: ${scheduledTime.toLocaleString()}</p><p>Starts in: <span class="countdown" data-time="${scheduledTime.toISOString()}">...</span></p>`;
            actionButton = `<button class="btn-primary btn-disabled" disabled>Starts Soon</button>`;
        } else if (type === 'completed') {
            actionButton = `<a href="/my-tests.html" class="btn-primary btn-secondary">View Results</a>`;
        }
        return `<div class="test-list-item"><div class="test-info"><h4>${test.title}</h4>${infoLine}</div><div class="test-actions">${actionButton}</div></div>`;
    };
    
    const startCountdownTimers = () => {
        const countdownElements = document.querySelectorAll('.countdown');
        if (countdownElements.length === 0) return;
        const timerUpdater = setInterval(() => {
            let allTimersFinished = true;
            countdownElements.forEach(el => {
                const scheduledTime = new Date(el.dataset.time);
                const now = new Date();
                const diff = scheduledTime - now;
                if (diff > 0) {
                    allTimersFinished = false;
                    const d = Math.floor(diff / (1000 * 60 * 60 * 24));
                    const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                    const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                    const s = Math.floor((diff % (1000 * 60)) / 1000);
                    el.textContent = `${d}d ${h}h ${m}m ${s}s`;
                } else {
                    el.textContent = "Started!";
                    el.closest('.test-list-item').querySelector('.btn-disabled')?.remove();
                }
            });
            if (allTimersFinished) clearInterval(timerUpdater);
        }, 1000);
    };
 const fetchMessages = async () => {
        try {
            const res = await fetch('/api/messages/my-messages', { headers: authHeader });
            const messages = await res.json();
            
            let unreadCount = 0;
            notificationList.innerHTML = messages.length === 0 
                ? '<p style="text-align:center; padding:20px;">No notifications.</p>'
                : messages.map(msg => {
                    if (!msg.isRead) unreadCount++;
                    return `<div class="notification-item ${!msg.isRead ? 'unread' : ''}"><h4>${msg.title}</h4><p>${msg.body}</p><div class="date">${new Date(msg.createdAt).toLocaleString()}</div></div>`;
                }).join('');

            if (unreadCount > 0) {
                notificationCount.textContent = unreadCount;
                notificationCount.style.display = 'flex'; // Use flex to center the number
            } else {
                notificationCount.style.display = 'none';
            }
        } catch (error) { 
            console.error('Failed to fetch messages', error);
            notificationList.innerHTML = '<p style="color:red; text-align:center;">Could not load messages.</p>';
        }
    };


// In public/js/student-dashboard.js

const loadUpiDetails = async () => {
    try {
        console.log("[JS] Calling /api/payments/upi-details...");
        const res = await fetch('/api/payments/upi-details', { headers: authHeader });
        
        console.log(`[JS] API response status: ${res.status}`);

        const responseData = await res.json(); // Get the JSON response regardless of status

        if (!res.ok) {
            // If the response is not OK, throw the error message from the JSON.
            console.error("[JS] API call failed. Server says:", responseData.message);
            throw new Error(responseData.message || 'Online payments are currently unavailable.');
        }

        // If we reach here, the response was OK (200).
        console.log("[JS] API call successful. Received data:", responseData);
        upiDetails = responseData; // This populates the global upiDetails object.
        
        // This is a sanity check.
        if (!upiDetails.upiId) {
            console.warn("[JS] Data received, but upiId is missing or empty.");
        }

    } catch (error) {
        console.error("[JS] An error occurred in loadUpiDetails catch block:", error);
        // Display the error on the page so it's impossible to miss.
        document.getElementById('payment-workflow-container').innerHTML = `<p style="color:var(--red); text-align:center;"><strong>Payment Error:</strong> ${error.message}</p>`;
    }
};
    // --- 4. EVENT LISTENERS ---

    amountForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const amount = amountToPayInput.value;
        if (!upiDetails.upiId || !upiDetails.upiName) {
            showNotification('Admin has not set up UPI details. Cannot generate QR.', 'error');
            return;
        }
        if (!amount || amount < 1) {
            showNotification('Please enter a valid amount.', 'error');
            return;
        }
        const upiString = `upi://pay?pa=${upiDetails.upiId}&pn=${encodeURIComponent(upiDetails.upiName)}&am=${amount}&cu=INR`;
        qrCodeCanvas.innerHTML = '';
        new QRCode(qrCodeCanvas, { text: upiString, width: 150, height: 150 });
        // The next line was missing from your provided code, it's needed for the proof form
        document.getElementById('amount-display').value = amount;
        upiIdDisplay.textContent = upiDetails.upiId;
        qrAmount.textContent = `₹${amount}`;
        paymentDetailsSection.style.display = 'block';
    });
    

   // In public/js/student-dashboard.js
proofForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const button = e.target.querySelector('button');
    button.disabled = true;
    button.textContent = 'Submitting...';

    // FormData will automatically collect all fields from the form
    const formData = new FormData(proofForm); 
    // We just need to add the amount separately
    formData.append('amount', amountToPayInput.value);

    // --- Aggressive Debugging ---
    console.log("Submitting Payment Proof. FormData contents:");
    for (let [key, value] of formData.entries()) { 
      console.log(`${key}:`, value);
    }
    // ----------------------------

    try {
        const res = await fetch('/api/payments/submit-proof', {
            method: 'POST',
            headers: { ...authHeader },
            body: formData
        });
        
        const result = await res.json();
        if (!res.ok) throw new Error(result.message);

        showNotification(result.message, 'success');
        proofForm.reset();
        amountForm.reset();
        paymentDetailsSection.style.display = 'none';

    } catch (error) {
        showNotification(error.message, 'error');
    } finally {
        button.disabled = false;
        button.textContent = 'Submit for Verification';
    }
});
    notificationBell.addEventListener('click', async () => {
        console.log("Notification bell clicked!"); // Add this for debugging
        notificationPanel.classList.add('open');
        
        // If there were unread messages, tell the backend to mark them as read
        if (notificationCount.style.display !== 'none') {
            notificationCount.style.display = 'none'; // Hide count immediately for better UX
            try {
                await fetch('/api/messages/mark-read', {
                    method: 'PATCH',
                    headers: authHeader
                });
                // Visually update the items to be read without a full refresh
                document.querySelectorAll('.notification-item.unread').forEach(item => item.classList.remove('unread'));
            } catch(error) {
                console.error("Failed to mark messages as read:", error);
            }
        }
    });

    closePanelBtn.addEventListener('click', () => {
        notificationPanel.classList.remove('open');
    });

    // notificationBell.addEventListener('click', async () => { /* ... */ });
    // closePanelBtn.addEventListener('click', () => { /* ... */ });
    // logoutBtn.addEventListener('click', () => { /* ... */ });
    
    
    // --- 5. INITIAL PAGE LOAD FUNCTION ---
    
    const initialLoad = async () => {
        amountToPayInput.disabled = true;
        generateQrBtn.disabled = true;
        generateQrBtn.textContent = 'Loading...';

        // Fetch everything at once
        await Promise.all([
            loadDashboardData(),
            loadUpiDetails(),
            fetchMessages()
        ]);
        
        // Enable the form only after UPI details are confirmed to be loaded
        if (upiDetails.upiId) {
            amountToPayInput.disabled = false;
            generateQrBtn.disabled = false;
            generateQrBtn.textContent = 'Generate QR';
        } else {
             generateQrBtn.textContent = 'Unavailable';
             generateQrBtn.title = 'Online payments are not set up by the admin.';
        }
    };
    

    initialLoad(); // Start the app
});