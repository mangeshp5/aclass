const express = require('express');
const router = express.Router();
const batchController = require('../controllers/batch.controller');
const { protect, restrictTo } = require('../middleware/auth.middleware');

// All batch-related routes should be accessible only by an admin.
// We apply the 'protect' and 'restrictTo' middleware to every route in this file.

router.post('/', protect, restrictTo('admin'), batchController.addBatch);
router.get('/', protect, restrictTo('admin'), batchController.getAllBatches);
router.get('/:id', protect, restrictTo('admin'), batchController.getBatchById);
router.put('/:id', protect, restrictTo('admin'), batchController.updateBatch);



// ================== NEW STUDENT-SPECIFIC ROUTE ==================
// This route allows a student to get ONLY their own batch details
router.get('/student/my-batch', protect, restrictTo('student'), batchController.getMyBatchDetails);
module.exports = router;