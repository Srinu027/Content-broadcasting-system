const rateLimit = require('express-rate-limit');

/**
 * Rate limiter for public broadcast endpoints.
 * Limits each IP to 100 requests per 15-minute window.
 */
const broadcastLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests, please try again later.',
  },
});

/**
 * Rate limiter for authentication endpoints.
 * Limits each IP to 20 requests per 15-minute window.
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts, please try again later.',
  },
});

module.exports = { broadcastLimiter, authLimiter };
