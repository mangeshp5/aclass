const Setting = require('../models/setting.model');
const Payment = require('../models/payment.model');
const Student = require('../models/student.model');
const Fee = require('../models/fee.model');

// ======================================================================
// --- Admin Functions ---
// ======================================================================

/**
 * Saves or updates the admin's UPI details.
 * This is the corrected version.
 */
exports.saveUpiSettings = async (req, res) => {
    try {
        const { upiId, upiName } = req.body;
        console.log("[SAVE UPI] Received settings to save:", { upiId, upiName });

        if (!upiId || !upiName) {
            return res.status(400).json({ message: 'Both UPI ID and UPI Name are required.' });
        }

        // Create the object that will be stored in the 'value' field.
        const upiDetailsPayload = {
            upiId: upiId,
            upiName: upiName
        };

        // Use 'findOneAndUpdate' with 'upsert' to either create a new setting
        // or update the existing one. This is the most reliable way.
        const updatedSetting = await Setting.findOneAndUpdate(
            { key: 'upiDetails' }, // The query to find the document
            { $set: { value: upiDetailsPayload } }, // The data to update/set
            { upsert: true, new: true, runValidators: true } // Options
        );
        
        console.log("[SAVE UPI] Successfully saved settings to DB:", updatedSetting);
        res.status(200).json({ message: 'UPI settings saved successfully.' });

    } catch (err) {
        console.error("SAVE UPI SETTINGS ERROR:", err);
        res.status(500).json({ message: 'Failed to save UPI settings due to a server error.' });
    }
};

/**
 * Gets all payments with a 'pending' status for admin verification.
 */
exports.getPendingPayments = async (req, res) => {
    try {
        console.log("[GET PENDING PAYMENTS] Admin is fetching pending payments...");
        const payments = await Payment.find({ status: 'pending' })
            .populate('student', 'name studentId') // Populate with student's name and ID
            .sort({ createdAt: -1 }); // Show the newest submissions first
        
        console.log(`[GET PENDING PAYMENTS] Found ${payments.length} pending payments.`);
        res.status(200).json(payments);
    } catch (err) {
        console.error("GET PENDING PAYMENTS ERROR:", err);
        res.status(500).json({ message: 'Failed to fetch pending payments.' });
    }
};

/**
 * Controller for an Admin to approve a payment.
 */
exports.approvePayment = async (req, res) => {
    try {
        const { paymentId } = req.params;
        console.log(`[APPROVE PAYMENT] Starting approval for payment ID: ${paymentId}`);

        const payment = await Payment.findById(paymentId);
        if (!payment || payment.status !== 'pending') {
            return res.status(404).json({ message: 'Payment not found or has already been processed.' });
        }

        // --- Perform the "Transaction" ---
        // Step 1: Find the student and update their feesPaid record in one atomic operation.
        const student = await Student.findByIdAndUpdate(
            payment.student,
            { $inc: { feesPaid: payment.amount } }, // Use $inc to safely increment the value
            { new: true } // Return the updated student document
        );

        if (!student) {
            // If the student was deleted after submitting payment, we can't proceed.
            payment.status = 'rejected';
            await payment.save();
            return res.status(404).json({ message: 'Associated student not found. Payment rejected.' });
        }
        console.log(`[APPROVE PAYMENT] Updated feesPaid for student: ${student.name}`);


        // ======================================================================
        // DEFINITIVE FIX: Create an official Fee document for history and receipts.
        // ======================================================================
        await Fee.create({
            student: payment.student,
            batch: student.batch, // Get the batch from the updated student record
            amount: payment.amount,
            paymentDate: payment.paymentDate,
            receiptNumber: `UPI-${payment.upiTransactionId}`, // Create a unique receipt number
            paymentMethod: 'Online',
            notes: `Approved via UPI verification. Ref: ${payment.upiTransactionId}`
        });
        console.log('[APPROVE PAYMENT] Created official Fee record.');


        // Step 3: Mark the payment submission as 'approved'
        payment.status = 'approved';
        await payment.save();
        console.log('[APPROVE PAYMENT] Marked payment submission as approved.');

        res.status(200).json({ message: 'Payment approved and student record updated successfully!' });

    } catch (err) {
        console.error("APPROVE PAYMENT ERROR:", err);
        res.status(500).json({ message: 'Failed to approve payment due to a server error.' });
    }
};

// --- Student Functions ---

// In src/controllers/payment.controller.js

// ...

exports.getUpiDetails = async (req, res) => {
    try {
        const upiSetting = await Setting.findOne({ key: 'upiDetails' });
        if (!upiSetting || !upiSetting.value || !upiSetting.value.upiId || !upiSetting.value.upiName) {
            return res.status(404).json({ message: 'Admin has not completed the UPI setup. Payments are disabled.' });
        }
        res.status(200).json(upiSetting.value);
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch UPI details.' });
    }
};


exports.submitPaymentProof = async (req, res) => {
    try {
        const studentId = req.user.profileId;
        const { amount, upiTransactionId } = req.body;

        // --- AGGRESSIVE DEBUGGING ---
        console.log('\n--- New Payment Proof Submission ---');
        console.log(`[SUBMIT PROOF-1] Received from student: ${studentId}`);
        console.log(`[SUBMIT PROOF-2] Request Body:`, req.body);
        console.log(`[SUBMIT PROOF-3] File Info from Multer:`, req.file);
        // -----------------------------

        if (!req.file) {
            console.error("[SUBMIT PROOF-FAIL] Multer did not process a file. 'req.file' is undefined.");
            return res.status(400).json({ message: 'Payment screenshot is a required field.' });
        }
        
        if (!amount || !upiTransactionId) {
            return res.status(400).json({ message: 'Amount and UPI Transaction ID are required.' });
        }

        console.log('[SUBMIT PROOF-4] Data is valid. Attempting to create Payment document...');

        const newPayment = await Payment.create({
            student: studentId,
            amount: parseFloat(amount),
            upiTransactionId: upiTransactionId.trim(),
            screenshotPath: req.file.path,
            status: 'pending' // Explicitly set status
        });

        console.log(`[SUBMIT PROOF-SUCCESS] Created new pending payment record with ID: ${newPayment._id}`);

        res.status(201).json({ message: 'Your payment proof has been submitted successfully for verification.' });

    } catch (err) {
        console.error("!!! SUBMIT PAYMENT PROOF FATAL ERROR:", err);
        res.status(400).json({ message: err.message || "A server error occurred while submitting your proof." });
    }
};