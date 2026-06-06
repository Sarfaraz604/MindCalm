/**
 * Auth routes
 */
const express = require('express');
const authController = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { signupRules, loginRules, validate } = require('../validators/authValidator');

const router = express.Router();

router.post('/signup', signupRules, validate, authController.signup);
router.post('/login', loginRules, validate, authController.login);

// Protected routes
router.get('/me', protect, authController.getMe);
router.post('/logout', protect, authController.logout);

module.exports = router;
