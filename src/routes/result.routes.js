const express = require('express');
const router = express.Router();
const resultController = require('../controllers/result.controller');

router.get('/students-for-exam', resultController.getStudentsAndResultsForExam);
router.post('/', resultController.saveResults);

module.exports = router;