const express = require('express');
const router = express.Router();
const examController = require('../controllers/exam.controller');

router.post('/', examController.createExam);
router.get('/', examController.getAllExams);

module.exports = router;