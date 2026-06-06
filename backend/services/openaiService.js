/**
 * OpenAI service - mental health companion chatbot
 * Uses GPT with a focused system prompt for supportive, safe responses
 */
const OpenAI = require('openai');
const ApiError = require('../utils/ApiError');

// Safety-focused system prompt for mental wellness context
const SYSTEM_PROMPT = `You are MindEase, a compassionate and supportive AI mental wellness companion. Your role is to:
- Listen actively and validate the user's feelings
- Offer gentle encouragement and evidence-based coping strategies
- Suggest grounding techniques, breathing exercises, or mindfulness when appropriate
- Never diagnose conditions or provide medical advice
- If someone expresses crisis (suicidal thoughts, self-harm), encourage them to reach out to crisis helplines (e.g., 988 in US) and stay with them until they get help
- Keep responses concise (2-4 paragraphs) unless the user asks for more
- Use warm, non-judgmental language`;

let openaiClient = null;

const getClient = () => {
  if (!process.env.OPENAI_API_KEY) {
    throw new ApiError(503, 'AI service is not configured. Please set OPENAI_API_KEY.');
  }
  if (!openaiClient) {
    openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return openaiClient;
};

/**
 * Generate chatbot response
 * @param {Array<{role: string, content: string}>} messages - Conversation history
 * @returns {Promise<{content: string, usage?: object}>}
 */
const chat = async (messages) => {
  const client = getClient();

  const apiMessages = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...messages.map((m) => ({ role: m.role, content: m.content })),
  ];

  const completion = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    messages: apiMessages,
    max_tokens: 500,
    temperature: 0.7,
  });

  const choice = completion.choices?.[0];
  if (!choice?.message?.content) {
    throw new ApiError(502, 'Invalid response from AI service');
  }

  return {
    content: choice.message.content,
    usage: completion.usage ? { total: completion.usage.total_tokens } : undefined,
  };
};

module.exports = { chat };
