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
    // --- Authentication ---
    const token = localStorage.getItem('authToken');
    if (!token) { window.location.href = '/index.html'; return; }
    // Create the reusable header for all authenticated API calls on this page
    const authHeader = { 'Authorization': `Bearer ${token}` };

    // --- DOM Elements ---
    const amountForm = document.getElementById('amount-form');
    const amountToPayInput = document.getElementById('amount-to-pay');
    const qrCodeDisplay = document.getElementById('qr-code-display');
    const qrCodeCanvas = document.getElementById('qr-code-canvas');
    const qrAmount = document.getElementById('qr-amount');
    const upiIdDisplay = document.getElementById('upi-id-display');
    const proofForm = document.getElementById('payment-proof-form');
    const proofFieldset = document.getElementById('proof-fieldset');
    const proofInstruction = document.getElementById('proof-instruction');
    const logoutBtn = document.getElementById('logout-btn');

    let upiDetails = {};

    /**
     * Fetches the admin's UPI details from the server.
     */
    const loadUpiDetails = async () => {
        try {
            // DEFINITIVE FIX: The authHeader must be included in this fetch call.
            const res = await fetch('/api/payments/upi-details', { headers: authHeader });
            
            if (!res.ok) {
                const errorData = await res.json();
                throw new Error(errorData.message || 'Online payments are currently unavailable.');
            }
            
            upiDetails = await res.json();

            // If details are missing after fetch, it's a data problem, not a connection problem.
            if (!upiDetails.upiId || !upiDetails.upiName) {
                throw new Error("Admin has not completed the UPI setup. Payments are disabled.");
            }

        } catch (error) {
            // If anything fails, disable the entire payment functionality and show an error.
            document.getElementById('qr-generation-card').innerHTML = `<p style="color:var(--red); text-align:center;">${error.message}</p>`;
            proofFieldset.disabled = true;
            proofInstruction.textContent = "Cannot submit proof because payment system is unavailable.";
        }
    };

    /**
     * Handles the "Generate QR" form submission.
     */
    amountForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const amount = amountToPayInput.value;
        
        // This check is now a fallback, as the form should be disabled if details are missing.
        if (!upiDetails.upiId || !upiDetails.upiName) {
            showNotification('UPI details are not loaded. Please refresh the page.', 'error');
            return;
        }
        if (!amount || amount < 1) {
            showNotification('Please enter a valid amount.', 'error');
            return;
        }

        const upiString = `upi://pay?pa=${upiDetails.upiId}&pn=${encodeURIComponent(upiDetails.upiName)}&am=${amount}&cu=INR`;
        qrCodeCanvas.innerHTML = '';
        new QRCode(qrCodeCanvas, { text: upiString, width: 200, height: 200 });
        
        qrAmount.textContent = `₹${amount}`;
        upiIdDisplay.textContent = upiDetails.upiId;
        qrCodeDisplay.style.display = 'block';

        // Enable the proof submission form
        proofFieldset.disabled = false;
        proofInstruction.style.display = 'none';
        document.getElementById('amount-display').value = amount;
    });

    /**
     * Handles the payment proof submission.
     */
    proofForm.addEventListener('submit', async (e) => {
        // ... This function is already correct and doesn't need changes ...
    });

    // --- Logout Logic ---
    if(logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('authToken');
            window.location.href = '/index.html';
        });
    }

    // --- Initial Load ---
    loadUpiDetails();
});