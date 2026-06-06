/**
 * Chat request validation
 */
const { body, param, query, validationResult } = require('express-validator');

const sendMessageRules = [
  body('message').trim().notEmpty().withMessage('Message is required').isLength({ max: 2000 }).withMessage('Message max 2000 characters'),
  body('chatId').optional().isMongoId().withMessage('Invalid chat ID'),
];

const getChatRules = [param('id').isMongoId().withMessage('Invalid chat ID')];
const listChatsRules = [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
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

module.exports = { sendMessageRules, getChatRules, listChatsRules, validate };
