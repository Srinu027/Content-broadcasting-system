const { error } = require('../utils/response.utils');

/**
 * Global Express Error Handler.
 * Catches all unhandled errors thrown in routes/middlewares.
 * Must be registered LAST in the middleware chain.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  console.error('[ErrorHandler]', {
    message: err.message,
    stack: process.env.NODE_ENV !== 'production' ? err.stack : undefined,
    path: req.path,
    method: req.method,
  });

  // Multer errors
  if (err.name === 'MulterError' || err.code === 'LIMIT_FILE_SIZE') {
    return error(res, `File upload error: ${err.message}`, 400);
  }

  // Validation errors (express-validator)
  if (err.type === 'entity.parse.failed') {
    return error(res, 'Invalid JSON in request body.', 400);
  }

  // PostgreSQL errors
  if (err.code === '23505') {
    return error(res, 'Duplicate entry. This resource already exists.', 409);
  }
  if (err.code === '23503') {
    return error(res, 'Referenced resource does not exist.', 400);
  }

  // JWT errors (fallback)
  if (err.name === 'JsonWebTokenError') {
    return error(res, 'Invalid token.', 401);
  }
  if (err.name === 'TokenExpiredError') {
    return error(res, 'Token expired.', 401);
  }

  // Default: use statusCode from error or 500
  const statusCode = err.statusCode || 500;
  const message =
    statusCode === 500 && process.env.NODE_ENV === 'production'
      ? 'Internal Server Error'
      : err.message || 'Internal Server Error';

  return error(res, message, statusCode);
};

module.exports = { errorHandler };
