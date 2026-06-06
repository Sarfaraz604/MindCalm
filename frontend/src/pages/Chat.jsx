import { useState, useRef, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { chatApi } from '../lib/api';

function formatRelativeDate(value) {
  return new Date(value).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function Chat() {
  const navigate = useNavigate();
  const { chatId: routeChatId } = useParams();
  const [messages, setMessages] = useState([]);
  const [chats, setChats] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingChats, setLoadingChats] = useState(true);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [error, setError] = useState('');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const activeChatId = routeChatId || null;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadChats = async ({ silent = false } = {}) => {
    if (!silent) {
      setLoadingChats(true);
    }

    try {
      const { data } = await chatApi.list({ limit: 50 });
      setChats(data.data.chats);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load conversations');
    } finally {
      setLoadingChats(false);
    }
  };

  useEffect(() => {
    loadChats();
  }, []);

  useEffect(() => {
    if (!activeChatId) {
      setMessages([]);
      setError('');
      return;
    }

    const loadConversation = async () => {
      setLoadingConversation(true);
      setError('');

      try {
        const { data } = await chatApi.get(activeChatId);
        setMessages(data.data.chat.messages);
      } catch (err) {
        setMessages([]);
        setError(err.response?.data?.message || 'Failed to load conversation');
        navigate('/chat', { replace: true });
      } finally {
        setLoadingConversation(false);
      }
    };

    loadConversation();
  }, [activeChatId, navigate]);

  const sendMessage = async (event) => {
    event?.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    setInput('');
    setLoading(true);
    setError('');
    const userMessage = { role: 'user', content: text };
    setMessages((currentMessages) => [...currentMessages, userMessage]);

    try {
      const { data } = await chatApi.sendMessage({
        message: text,
        chatId: activeChatId || undefined,
      });

      setMessages(data.data.messages);
      await loadChats({ silent: true });

      if (!activeChatId) {
        navigate(`/chat/${data.data.chatId}`, { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to get response');
      setMessages((currentMessages) => currentMessages.filter((message) => message !== userMessage));
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const startNewChat = () => {
    setMessages([]);
    setError('');
    navigate('/chat');
    inputRef.current?.focus();
  };

  const handleSelectChat = (id) => {
    navigate(`/chat/${id}`);
  };

  const handleDeleteChat = async (id) => {
    if (!confirm('Delete this conversation?')) return;

    try {
      await chatApi.delete(id);
      setChats((currentChats) => currentChats.filter((chat) => chat.id !== id));

      if (activeChatId === id) {
        navigate('/chat', { replace: true });
        setMessages([]);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete conversation');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-800">AI Companion</h1>
          <p className="text-slate-600 mt-1">A supportive space to share how you're feeling</p>
        </div>
        {(messages.length > 0 || activeChatId) && (
          <button
            onClick={startNewChat}
            className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium"
          >
            New chat
          </button>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden grid lg:grid-cols-[280px_minmax(0,1fr)] min-h-[500px] h-[calc(100vh-240px)]">
        <aside className="border-r border-slate-200 flex flex-col min-h-0">
          <div className="px-4 py-3 border-b border-slate-200">
            <p className="font-semibold text-slate-800">Conversations</p>
            <p className="text-sm text-slate-500 mt-1">Pick up where you left off</p>
          </div>
          <div className="flex-1 overflow-y-auto">
            {loadingChats ? (
              <div className="p-4 text-sm text-slate-500">Loading conversations...</div>
            ) : chats.length === 0 ? (
              <div className="p-4 text-sm text-slate-500">No saved chats yet.</div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {chats.map((chat) => (
                  <li key={chat.id} className={activeChatId === chat.id ? 'bg-brand-50' : ''}>
                    <div className="px-4 py-3 flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => handleSelectChat(chat.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="font-medium text-slate-800 truncate">{chat.title}</p>
                        <p className="text-sm text-slate-500 truncate mt-1">{chat.lastMessage || 'No messages yet'}</p>
                        <p className="text-xs text-slate-400 mt-2">
                          Updated {formatRelativeDate(chat.updatedAt || chat.createdAt)}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteChat(chat.id)}
                        className="text-xs text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
        <div className="flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {loadingConversation ? (
              <div className="text-center py-12 text-slate-500">Loading conversation...</div>
            ) : messages.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <p className="font-medium text-slate-700">Start a conversation</p>
                <p className="text-sm mt-1">Share what's on your mind. I'm here to listen.</p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  {[
                    "I've been feeling anxious lately",
                    'What are some grounding techniques?',
                    "I had a rough day at work",
                  ].map((suggestion) => (
                    <button
                      key={suggestion}
                      onClick={() => {
                        setInput(suggestion);
                        inputRef.current?.focus();
                      }}
                      className="px-3 py-1.5 text-sm rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((message, index) => (
                <div
                  key={`${message.role}-${index}`}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-4 py-2.5 ${
                      message.role === 'user'
                        ? 'bg-brand-600 text-white'
                        : 'bg-slate-100 text-slate-800'
                    }`}
                  >
                    <p className="whitespace-pre-wrap text-sm">{message.content}</p>
                  </div>
                </div>
              ))
            )}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-slate-100 rounded-xl px-4 py-2.5">
                  <span className="inline-flex gap-1">
                    <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
          {error && (
            <div className="px-4 py-2 bg-red-50 text-red-700 text-sm border-t border-red-100">
              {error}
            </div>
          )}
          <form onSubmit={sendMessage} className="p-4 border-t border-slate-200">
            <div className="flex gap-2">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Type your message..."
                className="flex-1 px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
                disabled={loading}
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="px-4 py-2.5 bg-brand-600 text-white font-medium rounded-lg hover:bg-brand-700 disabled:opacity-50"
              >
                Send
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
