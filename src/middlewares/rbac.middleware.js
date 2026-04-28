const { error } = require('../utils/response.utils');

/**
 * Role-Based Access Control Middleware.
 * Returns a middleware function that checks if the authenticated user
 * has one of the allowed roles.
 *
 * @param {...string} roles - Allowed roles (e.g., 'principal', 'teacher')
 * @returns {import('express').RequestHandler}
 *
 * @example
 * router.get('/admin', authenticate, requireRole('principal'), handler);
 * router.get('/any', authenticate, requireRole('principal', 'teacher'), handler);
 */
const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return error(res, 'Authentication required.', 401);
    }

    if (!roles.includes(req.user.role)) {
      return error(
        res,
        `Access denied. Required role(s): ${roles.join(', ')}. Your role: ${req.user.role}.`,
        403
      );
    }

    next();
  };
};

module.exports = { requireRole };
