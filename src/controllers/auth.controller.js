const { validationResult } = require('express-validator');
const AuthService = require('../services/auth.service');
const { success, error } = require('../utils/response.utils');

/**
 * Auth Controller — thin HTTP layer for authentication endpoints.
 */
const AuthController = {
  /**
   * POST /api/auth/register
   * Register a new user (teacher or principal).
   */
  async register(req, res, next) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return error(res, 'Validation failed.', 400, errors.array());
      }

      const { name, email, password, role } = req.body;
      const result = await AuthService.register({ name, email, password, role });

      return success(res, result, 'User registered successfully.', 201);
    } catch (err) {
      next(err);
    }
  },

  /**
   * POST /api/auth/login
   * Login and receive a JWT token.
   */
  async login(req, res, next) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return error(res, 'Validation failed.', 400, errors.array());
      }

      const { email, password } = req.body;
      const result = await AuthService.login({ email, password });

      return success(res, result, 'Login successful.');
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/auth/me
   * Get current authenticated user's profile.
   */
  async me(req, res, next) {
    try {
      const user = await AuthService.getProfile(req.user.id);
      return success(res, user, 'Profile retrieved successfully.');
    } catch (err) {
      next(err);
    }
  },
};

module.exports = AuthController;
