const { verifyToken } = require('../utils/jwt.utils');
const { error } = require('../utils/response.utils');

/**
 * JWT Authentication Middleware.
 * Verifies the Bearer token from the Authorization header
 * and attaches decoded user info to req.user.
 */
const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return error(res, 'Access denied. No token provided.', 401);
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      return error(res, 'Access denied. No token provided.', 401);
    }

    const decoded = verifyToken(token);
    req.user = {
      id: decoded.userId,
      role: decoded.role,
      email: decoded.email,
    };

    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return error(res, 'Token expired. Please login again.', 401);
    }
    if (err.name === 'JsonWebTokenError') {
      return error(res, 'Invalid token.', 401);
    }
    return error(res, 'Authentication failed.', 401);
  }
};

module.exports = { authenticate };
