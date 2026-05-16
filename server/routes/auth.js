const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  signup,
  login,
  getMe,
  searchUsers,
  signupValidation,
  loginValidation
} = require('../controllers/authController');

// Public routes
router.post('/signup', signupValidation, signup);
router.post('/login', loginValidation, login);

// Protected routes
router.get('/me', auth, getMe);
router.get('/users/search', auth, searchUsers);

module.exports = router;
