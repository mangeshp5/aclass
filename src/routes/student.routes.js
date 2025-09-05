const express = require('express');
const router = express.Router();
const studentController = require('../controllers/student.controller');

router.post('/', studentController.addStudent);
router.get('/', studentController.getAllStudents);
router.get('/:id', studentController.getStudentById);
router.put('/:id', studentController.updateStudent);

module.exports = router;