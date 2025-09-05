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
    const authHeader = { 'Authorization': `Bearer ${token}` };

    // --- 2. DOM ELEMENT REFERENCES ---
    const amountForm = document.getElementById('amount-form');
    const amountToPayInput = document.getElementById('amount-to-pay');
    const generateQrBtn = amountForm.querySelector('button');
    const paymentDetailsSection = document.getElementById('payment-details-section');
    const qrCodeCanvas = document.getElementById('qr-code-canvas');
    const upiIdDisplay = document.getElementById('upi-id-display');
    const proofForm = document.getElementById('payment-proof-form');
    const qrAmount = document.getElementById('qr-amount');
    
    let upiDetails = {}; // This will hold the fetched UPI info

    // --- 3. CORE LOGIC FUNCTIONS ---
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

    /**
     * Fetches the admin's UPI details from the server.
     */
    const loadUpiDetails = async () => {
        try {
            const res = await fetch('/api/payments/upi-details', { headers: authHeader });
            if (!res.ok) throw new Error((await res.json()).message || 'Online payments unavailable.');
            upiDetails = await res.json();
            // Enable the form once details are successfully loaded
            amountToPayInput.disabled = false;
            generateQrBtn.disabled = false;
            generateQrBtn.textContent = 'Generate QR';
        } catch (error) {
            console.error("UPI Load Error:", error);
            document.getElementById('payment-workflow-container').innerHTML = `<p style="text-align:center; color:var(--text-light);">${error.message}</p>`;
            generateQrBtn.textContent = 'Unavailable';
        }
    };

    /**
     * Handles the "Generate QR" button click.
     */
    const handleGenerateQr = (e) => {
        e.preventDefault();
        const amount = amountToPayInput.value;
        
        if (!upiDetails.upiId || !upiDetails.upiName) {
            showNotification('Admin UPI details are not set up correctly. Cannot generate QR.', 'error');
            return;
        }
        if (!amount || amount < 1) {
            showNotification('Please enter a valid amount.', 'error');
            return;
        }

        const upiString = `upi://pay?pa=${upiDetails.upiId}&pn=${encodeURIComponent(upiDetails.upiName)}&am=${amount}&cu=INR`;
        
        qrCodeCanvas.innerHTML = '';
        new QRCode(qrCodeCanvas, {
            text: upiString,
            width: 150,
            height: 150,
            colorDark: "#000000",
            colorLight: "#ffffff",
            correctLevel: QRCode.CorrectLevel.H
        });
        
        // This input does not exist, so we will set the amount on the form itself.
        // We will retrieve it later from the `amountToPayInput`.
        qrAmount.textContent = `₹${amount}`;
        upiIdDisplay.textContent = upiDetails.upiId;
        paymentDetailsSection.style.display = 'block';
    };

    /**
     * Handles the submission of the payment proof form.
     */
    const handleSubmitProof = async (e) => {
        e.preventDefault();
        const formData = new FormData();
        const screenshotFile = document.getElementById('paymentScreenshot').files[0];
        const upiTransactionId = document.getElementById('upiTransactionId').value;

        if (!screenshotFile || !upiTransactionId) {
            showNotification('Please provide the transaction ID and a screenshot.', 'error');
            return;
        }
        
        // Get the amount from the original input field
        formData.append('amount', amountToPayInput.value);
        formData.append('upiTransactionId', upiTransactionId);
        formData.append('paymentScreenshot', screenshotFile);

        const button = e.target.querySelector('button');
        button.disabled = true;
        button.textContent = 'Submitting...';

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
                    return `<div class="notification-item ${!msg.isRead?'unread':''}"><h4>${msg.title}</h4><p>${msg.body}</p><div class="date">${new Date(msg.createdAt).toLocaleString()}</div></div>`;
                }).join('');
            if (unreadCount > 0) {
                notificationCount.textContent = unreadCount;
                notificationCount.style.display = 'flex';
            } else {
                notificationCount.style.display = 'none';
            }
        } catch (error) { console.error('Failed to fetch messages', error); }
    };


    // --- 4. EVENT LISTENERS ---
    amountForm.addEventListener('submit', handleGenerateQr);
    proofForm.addEventListener('submit', handleSubmitProof);
    document.getElementById('logout-btn').addEventListener('click', () => {
        localStorage.removeItem('authToken');
        window.location.href = '/index.html';
    });
    // Add other listeners for notifications etc. if needed


    // --- 5. INITIAL PAGE LOAD ---
    const initialLoad = () => {
        // Disable form while loading data
        amountToPayInput.disabled = true;
        generateQrBtn.disabled = true;
        generateQrBtn.textContent = 'Loading...';

        // Load all necessary data
        loadDashboardData(); // Assuming this is defined elsewhere if needed
        fetchMessages();
        //  // Assuming this is defined elsewhere if needed
        loadUpiDetails();
    };

    initialLoad();
});