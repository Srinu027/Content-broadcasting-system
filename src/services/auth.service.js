const bcrypt = require('bcryptjs');
const UserModel = require('../models/user.model');
const { signToken } = require('../utils/jwt.utils');

const SALT_ROUNDS = 10;

/**
 * Auth Service — handles registration and login business logic.
 */
const AuthService = {
  /**
   * Register a new user.
   * @throws Error if email already exists
   */
  async register({ name, email, password, role }) {
    // Check if email already exists
    const existingUser = await UserModel.findByEmail(email);
    if (existingUser) {
      const err = new Error('Email already registered.');
      err.statusCode = 409;
      throw err;
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    // Create user
    const user = await UserModel.create({ name, email, passwordHash, role });

    // Generate JWT
    const token = signToken({ userId: user.id, role: user.role, email: user.email });

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        created_at: user.created_at,
      },
      token,
    };
  },

  /**
   * Login an existing user.
   * @throws Error if credentials are invalid
   */
  async login({ email, password }) {
    // Find user by email
    const user = await UserModel.findByEmail(email);
    if (!user) {
      const err = new Error('Invalid email or password.');
      err.statusCode = 401;
      throw err;
    }

    // Compare passwords
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      const err = new Error('Invalid email or password.');
      err.statusCode = 401;
      throw err;
    }

    // Generate JWT
    const token = signToken({ userId: user.id, role: user.role, email: user.email });

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        created_at: user.created_at,
      },
      token,
    };
  },

  /**
   * Get current user profile.
   */
  async getProfile(userId) {
    const user = await UserModel.findById(userId);
    if (!user) {
      const err = new Error('User not found.');
      err.statusCode = 404;
      throw err;
    }
    return user;
  },
};

module.exports = AuthService;
