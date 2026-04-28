const { body, param, query: queryValidator } = require('express-validator');

/**
 * Validation chains for different endpoints.
 */

// Auth validators
const registerValidation = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Invalid email format')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role')
    .trim()
    .notEmpty().withMessage('Role is required')
    .isIn(['principal', 'teacher']).withMessage('Role must be either principal or teacher'),
];

const loginValidation = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Invalid email format')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required'),
];

// Content validators
const uploadContentValidation = [
  body('title')
    .trim()
    .notEmpty().withMessage('Title is required')
    .isLength({ max: 255 }).withMessage('Title must be at most 255 characters'),
  body('subject')
    .trim()
    .notEmpty().withMessage('Subject is required')
    .isLength({ max: 100 }).withMessage('Subject must be at most 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 5000 }).withMessage('Description must be at most 5000 characters'),
  body('start_time')
    .optional()
    .isISO8601().withMessage('start_time must be a valid ISO 8601 date'),
  body('end_time')
    .optional()
    .isISO8601().withMessage('end_time must be a valid ISO 8601 date'),
  body('rotation_duration')
    .optional()
    .isInt({ min: 1, max: 1440 }).withMessage('rotation_duration must be between 1 and 1440 minutes'),
];

// Approval validators
const rejectValidation = [
  body('reason')
    .trim()
    .notEmpty().withMessage('Rejection reason is required'),
];

// UUID param validator
const uuidParamValidation = (paramName = 'id') => [
  param(paramName)
    .isUUID().withMessage(`${paramName} must be a valid UUID`),
];

module.exports = {
  registerValidation,
  loginValidation,
  uploadContentValidation,
  rejectValidation,
  uuidParamValidation,
};
