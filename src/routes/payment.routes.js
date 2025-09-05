const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/payment.controller');
const { protect, restrictTo } = require('../middleware/auth.middleware');
const multer = require('multer');

// --- Multer Configuration for Payment Screenshots ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/screenshots/'),
    filename: (req, file, cb) => {
        const extension = file.mimetype.split('/')[1] || 'png';
        cb(null, `payment-${req.user.profileId}-${Date.now()}.${extension}`);
    }
});
const upload = multer({ storage: storage });

// --- Admin Routes ---
router.post('/settings/upi', protect, restrictTo('admin'), paymentController.saveUpiSettings);
router.get('/pending', protect, restrictTo('admin'), paymentController.getPendingPayments);
router.patch('/:paymentId/approve', protect, restrictTo('admin'), paymentController.approvePayment);

// --- Student Routes ---
router.get('/upi-details', protect, restrictTo('student'), paymentController.getUpiDetails);

// This route must use multer to handle the screenshot upload.
// The field name 'paymentScreenshot' MUST match the name in the frontend FormData.
router.post(
    '/submit-proof', 
    protect, 
    restrictTo('student'), 
    upload.single('paymentScreenshot'), // Looks for a file field named 'paymentScreenshot'
    paymentController.submitPaymentProof
);

module.exports = router;