const express = require('express');
const router = express.Router();
const teacherController = require('../controllers/teacher.controller');

// This line requires 'teacherController.addTeacher' to be a function
router.post('/', teacherController.addTeacher);

// This line requires 'teacherController.getAllTeachers' to be a function
router.get('/', teacherController.getAllTeachers);

module.exports = router;