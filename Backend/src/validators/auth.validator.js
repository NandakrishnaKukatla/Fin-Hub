import { body } from 'express-validator';

/**
 * Validation rules for user registration.
 */
export const registerValidator = [
  body('name')
    .isString()
    .withMessage('Name must be a string')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ max: 100 })
    .withMessage('Name must be at most 100 characters long'),
  body('email')
    .isString()
    .withMessage('Email must be a string')
    .trim()
    .isLength({ max: 254 })
    .withMessage('Email must be at most 254 characters long')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .toLowerCase(),
  body('password')
    .isString()
    .withMessage('Password must be a string')
    .isLength({ min: 6, max: 72 })
    .withMessage('Password must be between 6 and 72 characters long'),
];

/**
 * Validation rules for user login.
 */
export const loginValidator = [
  body('email')
    .isString()
    .withMessage('Email must be a string')
    .trim()
    .isLength({ max: 254 })
    .withMessage('Email must be at most 254 characters long')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .toLowerCase(),
  body('password')
    .isString()
    .withMessage('Password must be a string')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ max: 72 })
    .withMessage('Password must be at most 72 characters long'),
];

/**
 * Validation rules for Google OAuth login.
 */
export const googleLoginValidator = [
  body('token')
    .isString()
    .withMessage('Google token must be a string')
    .trim()
    .notEmpty()
    .withMessage('Token required')
    .isLength({ max: 4096 })
    .withMessage('Invalid token length'),
];
