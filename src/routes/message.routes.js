const express = require('express');
const router = express.Router();
const messageController = require('../controllers/message.controller');
const { protect, restrictTo } = require('../middleware/auth.middleware');

// --- Admin Route ---
// POST /api/messages/send
router.post('/send', protect, restrictTo('admin'), messageController.sendMessage);

// --- Student Routes ---
// GET /api/messages/my-messages
router.get('/my-messages', protect, restrictTo('student'), messageController.getMyMessages);

// PATCH /api/messages/mark-read
router.patch('/mark-read', protect, restrictTo('student'), messageController.markMessagesAsRead);


module.exports = router;