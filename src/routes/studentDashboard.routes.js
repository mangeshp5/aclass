const express = require('express');
const router = express.Router();
const studentDashboardController = require('../controllers/studentDashboard.controller');
const { protect, restrictTo } = require('../middleware/auth.middleware');

// All routes are protected and for the 'student' role only.
router.use(protect, restrictTo('student'));

//  GET /api/student-dashboard/
router.get('/', studentDashboardController.getDashboardData);

//  GET /api/student-dashboard/test-history
router.get('/test-history', studentDashboardController.getTestHistory);

// ================== NEW PROFILE ROUTES ==================
//  GET /api/student-dashboard/my-profile
router.get('/my-profile', studentDashboardController.getMyProfile);

//  PUT /api/student-dashboard/my-profile
router.put('/my-profile', studentDashboardController.updateMyProfile);


module.exports = router;