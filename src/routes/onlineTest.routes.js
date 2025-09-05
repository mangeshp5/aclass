const express = require('express');
const router = express.Router();
const onlineTestController = require('../controllers/onlineTest.controller');
const { protect, restrictTo } = require('../middleware/auth.middleware');

// --- Admin Routes ---
router.post('/questions/bulk', protect, restrictTo('admin'), onlineTestController.addMultipleQuestions);
router.get('/questions', protect, restrictTo('admin'), onlineTestController.getQuestionsBySubject);
router.post('/tests', protect, restrictTo('admin'), onlineTestController.createOnlineTest);
router.get('/tests', protect, restrictTo('admin'), onlineTestController.getOnlineTests);

// --- Student Routes ---
// This route should also be protected
router.get('/tests/:testId/take', protect, restrictTo('student'), onlineTestController.getTestForStudent);
// CRITICAL FIX: Add the 'protect' middleware here
router.post('/tests/:testId/submit', protect, restrictTo('student'), onlineTestController.submitTest);
router.get('/tests/:testId/results', protect, restrictTo('admin'), onlineTestController.getResultsForTest);

module.exports = router;