/**
 * Mood entry request validation
 */
const { body, param, query, validationResult } = require('express-validator');
const MoodEntry = require('../models/MoodEntry');

const createMoodRules = [
  body('date').optional().isISO8601().withMessage('Invalid date format'),
  body('mood')
    .isIn(MoodEntry.MOOD_VALUES)
    .withMessage(`Mood must be one of: ${MoodEntry.MOOD_VALUES.join(', ')}`),
  body('notes').optional().isString().isLength({ max: 1000 }).withMessage('Notes max 1000 characters'),
  body('energyLevel').optional().isInt({ min: 1, max: 5 }).withMessage('Energy level must be 1-5'),
  body('activities').optional().isArray().withMessage('Activities must be an array'),
  body('activities.*').optional().isString().isLength({ max: 50 }).withMessage('Activity max 50 chars'),
];

const updateMoodRules = [
  param('id').isMongoId().withMessage('Invalid mood entry ID'),
  body('mood')
    .optional()
    .isIn(MoodEntry.MOOD_VALUES)
    .withMessage(`Mood must be one of: ${MoodEntry.MOOD_VALUES.join(', ')}`),
  body('notes').optional().isString().isLength({ max: 1000 }).withMessage('Notes max 1000 characters'),
  body('energyLevel').optional().isInt({ min: 1, max: 5 }).withMessage('Energy level must be 1-5'),
  body('activities').optional().isArray().withMessage('Activities must be an array'),
  body('activities.*').optional().isString().isLength({ max: 50 }).withMessage('Activity max 50 chars'),
];

const getMoodByIdRules = [param('id').isMongoId().withMessage('Invalid mood entry ID')];

const listMoodRules = [
  query('startDate').optional().isISO8601().withMessage('Invalid startDate'),
  query('endDate').optional().isISO8601().withMessage('Invalid endDate'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be positive'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be 1-100'),
];

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const ApiError = require('../utils/ApiError');
    const message = errors.array().map((e) => e.msg).join('. ');
    return next(new ApiError(400, message));
  }
  next();
};

module.exports = {
  createMoodRules,
  updateMoodRules,
  getMoodByIdRules,
  listMoodRules,
  validate,
};
