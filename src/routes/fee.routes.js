const express = require('express');
const router = express.Router();
const feeController = require('../controllers/fee.controller');

router.post('/', feeController.collectFee);
router.get('/', feeController.getAllFeeRecords);

module.exports = router;