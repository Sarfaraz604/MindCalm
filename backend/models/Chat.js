
const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ['user', 'assistant', 'system'],
      required: true,
    },
    content: {
      type: String,
      required: true,
      maxlength: [10000, 'Message content too long'],
    },
  },
  { _id: true, timestamps: true }
);

const chatSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      default: 'New Conversation',
      maxlength: [100, 'Title too long'],
    },
    messages: [messageSchema],
  
    totalTokens: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
);


chatSchema.index({ user: 1, updatedAt: -1 }); 
module.exports = mongoose.model('Chat', chatSchema);
