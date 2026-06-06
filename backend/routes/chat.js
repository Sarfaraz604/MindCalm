/**
 * Chat routes - AI companion (all protected)
 */
const express = require('express');
const chatController = require('../controllers/chatController');
const { protect } = require('../middleware/auth');
const {
  sendMessageRules,
  getChatRules,
  listChatsRules,
  validate,
} = require('../validators/chatValidator');

const router = express.Router();

router.use(protect);

router.post('/message', sendMessageRules, validate, chatController.sendMessage);
router.get('/', listChatsRules, validate, chatController.listChats);
router.get('/:id', getChatRules, validate, chatController.getChat);
router.delete('/:id', getChatRules, validate, chatController.deleteChat);

module.exports = router;
