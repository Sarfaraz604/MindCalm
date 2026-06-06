/**
 * API client with auth interceptors
 */
import axios from 'axios';

const API_BASE = '/api/v1';
let unauthorizedHandler = null;

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

export const registerUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler;

  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = null;
    }
  };
};

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    if (err.response?.status === 401 && !err.config?.skipAuthRedirect) {
      unauthorizedHandler?.();
    }

    return Promise.reject(err);
  }
);

// Auth
export const authApi = {
  signup: (payload) => api.post('/auth/signup', payload, { skipAuthRedirect: true }),
  login: (payload) => api.post('/auth/login', payload, { skipAuthRedirect: true }),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me', { skipAuthRedirect: true }),
};

// Mood
export const moodApi = {
  create: (payload) => api.post('/mood', payload),
  list: (params) => api.get('/mood', { params }),
  analytics: (params) => api.get('/mood/analytics', { params }),
  get: (id) => api.get(`/mood/${id}`),
  update: (id, payload) => api.patch(`/mood/${id}`, payload),
  delete: (id) => api.delete(`/mood/${id}`),
};

// Chat
export const chatApi = {
  sendMessage: (payload) => api.post('/chat/message', payload),
  list: (params) => api.get('/chat', { params }),
  get: (id) => api.get(`/chat/${id}`),
  delete: (id) => api.delete(`/chat/${id}`),
};

export default api;
