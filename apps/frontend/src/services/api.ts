import axios from 'axios';
import { useAuthStore } from '../stores/authStore';
import { IS_DEMO } from '../config/app';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:47821';

// Demo mode must only ever talk to the local demo backend.
if (IS_DEMO && !/^http:\/\/(localhost|127\.0\.0\.1):\d+\/?$/.test(API_BASE_URL)) {
  throw new Error(`Demo mode refuses non-local API URL: ${API_BASE_URL}`);
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      const { token, logout } = useAuthStore.getState();
      if (token) {
        logout();
        if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  },
);

export default api;
