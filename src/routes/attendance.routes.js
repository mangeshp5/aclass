const express = require('express');
const router = express.Router();
const attendanceController = require('../controllers/attendance.controller');

// Route to get students of a batch
router.get('/students', attendanceController.getStudentsForAttendance);

// Route to save attendance data
router.post('/', attendanceController.saveAttendance);

// ================== NEW ROUTE ==================
// Route to get an attendance report
// e.g., GET /api/attendance/report?date=2024-05-21&batchId=...
router.get('/report', attendanceController.getAttendanceReport);

module.exports = router;