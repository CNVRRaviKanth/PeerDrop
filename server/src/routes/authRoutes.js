const express = require('express');
const router = express.Router();
const { authLimiter } = require('../middlewares/rateLimiter');
const { requireAuth } = require('../middlewares/auth');
const { register, login, refresh, logout, getMe, updatePassword, deleteAccount } = require('../controllers/authController');

// Apply rate limiter to auth endpoints
router.use(authLimiter);

// Public Routes
router.post('/register', register);
router.post('/login', login);
router.post('/refresh', refresh);
router.post('/logout', logout);

// Protected Routes
router.get('/me', requireAuth, getMe);
router.put('/password', requireAuth, updatePassword);
router.delete('/account', requireAuth, deleteAccount);

module.exports = router;
