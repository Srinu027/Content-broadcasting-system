const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/auth.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { authLimiter } = require('../middlewares/rateLimiter.middleware');
const { registerValidation, loginValidation } = require('../utils/validators');

// POST /api/auth/register — Public
router.post('/register', authLimiter, registerValidation, AuthController.register);

// POST /api/auth/login — Public
router.post('/login', authLimiter, loginValidation, AuthController.login);

// GET /api/auth/me — Private (any authenticated user)
router.get('/me', authenticate, AuthController.me);

module.exports = router;
