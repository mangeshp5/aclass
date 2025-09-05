const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');

router.post('/login', authController.login);
// The '/register/student' route is removed.

module.exports = router;