import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  
  register: (email: string, password: string, name?: string) =>
    api.post('/auth/register', { email, password, name }),
  
  verify: (token: string) =>
    api.get('/auth/verify', {
      headers: { Authorization: `Bearer ${token}` },
    }),
};

export const feedbackApi = {
  getAll: (params?: { limit?: number; offset?: number; category?: string; sentiment?: string }) =>
    api.get('/feedback', { params }),
  
  getOne: (id: number) =>
    api.get(`/feedback/${id}`),
  
  create: (data: { url: string; title?: string; content: string; category?: string; metadata?: any }) =>
    api.post('/feedback', data),
  
  update: (id: number, data: { title?: string; content?: string; category?: string }) =>
    api.put(`/feedback/${id}`, data),
  
  delete: (id: number) =>
    api.delete(`/feedback/${id}`),
  
  getStats: () =>
    api.get('/feedback/stats/summary'),
};

export const insightsApi = {
  getAll: (params?: { limit?: number; offset?: number }) =>
    api.get('/insights', { params }),
  
  getOne: (id: number) =>
    api.get(`/insights/${id}`),
  
  generate: (data?: { feedbackIds?: number[]; timeframe?: number }) =>
    api.post('/insights/generate', data || {}),
};

export const userApi = {
  getProfile: () =>
    api.get('/user/profile'),
  
  updateProfile: (data: { name?: string; email?: string }) =>
    api.put('/user/profile', data),
  
  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    api.put('/user/password', data),
};

export default api;

