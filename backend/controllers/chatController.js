/**
 * Chat controller - AI mental health companion
 */
const Chat = require('../models/Chat');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const openaiService = require('../services/openaiService');

/**
 * @route   POST /api/v1/chat/message
 * @body    { message, chatId? }
 * @desc    Send message to AI, get response. Creates new chat if no chatId.
 */
const sendMessage = asyncHandler(async (req, res) => {
  const { message, chatId } = req.body;
  const userId = req.user._id;

  let chat;

  if (chatId) {
    chat = await Chat.findOne({ _id: chatId, user: userId });
    if (!chat) throw new ApiError(404, 'Chat not found');
  } else {
    chat = await Chat.create({
      user: userId,
      title: message.slice(0, 50) + (message.length > 50 ? '...' : ''),
      messages: [],
    });
  }

  // Build history for OpenAI: existing messages + new user message (last 20 for context)
  const existing = chat.messages.slice(-20).map((m) => ({ role: m.role, content: m.content }));
  const history = [...existing, { role: 'user', content: message }];

  const { content, usage } = await openaiService.chat(history);

  // Persist user message and assistant response
  chat.messages.push({ role: 'user', content: message });
  chat.messages.push({ role: 'assistant', content });
  if (usage?.total) chat.totalTokens += usage.total;
  await chat.save();

  res.json({
    status: 'success',
    data: {
      chatId: chat._id,
      message: { role: 'assistant', content },
      messages: chat.messages,
    },
  });
});

/**
 * @route   GET /api/v1/chat
 * @query   page, limit
 */
const listChats = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  const [chats, total] = await Promise.all([
    Chat.find({ user: req.user._id })
      .select('title createdAt updatedAt messages')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .lean(),
    Chat.countDocuments({ user: req.user._id }),
  ]);

  // Trim messages for list view (e.g. last message preview)
  const chatsWithPreview = chats.map((c) => ({
    id: c._id,
    title: c.title,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
    messageCount: c.messages?.length || 0,
    lastMessage: c.messages?.[c.messages.length - 1]?.content?.slice(0, 80) || '',
  }));

  res.json({
    status: 'success',
    data: {
      chats: chatsWithPreview,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit)),
      },
    },
  });
});

/**
 * @route   GET /api/v1/chat/:id
 */
const getChat = asyncHandler(async (req, res) => {
  const chat = await Chat.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!chat) throw new ApiError(404, 'Chat not found');

  res.json({
    status: 'success',
    data: { chat },
  });
});

/**
 * @route   DELETE /api/v1/chat/:id
 */
const deleteChat = asyncHandler(async (req, res) => {
  const result = await Chat.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!result) throw new ApiError(404, 'Chat not found');

  res.json({ status: 'success', message: 'Chat deleted' });
});

module.exports = { sendMessage, listChats, getChat, deleteChat };
