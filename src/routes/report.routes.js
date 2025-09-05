const express = require('express');
const router = express.Router();
const reportController = require('../controllers/report.controller');

router.get('/fee-defaulters', reportController.getFeeDefaulters);
router.get('/fee-collection', reportController.getFeeCollectionReport);

module.exports = router;