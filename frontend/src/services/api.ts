import axios from 'axios';

const getBaseURL = () => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  // Auto-detect GitHub Pages production host and route to Render secure backend
  if (window.location.hostname.includes('github.io')) {
    return 'https://mindscape-ai-f5b0.onrender.com/api/v1';
  }
  return 'http://localhost:7000/api/v1';
};

const API_URL = getBaseURL();

export const api = axios.create({
  baseURL: API_URL,
});

// Request interceptor to add JWT token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('neuroverse_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Response interceptor to handle unauthorized response
api.interceptors.response.use((response) => {
  return response;
}, (error) => {
  if (error.response && error.response.status === 401) {
    localStorage.removeItem('neuroverse_token');
    localStorage.removeItem('neuroverse_user');
    localStorage.removeItem('neuroverse_project_id');
    window.location.href = window.location.pathname.startsWith('/MindScape-AI') ? '/MindScape-AI/#/login' : '/#/login';
  }
  return Promise.reject(error);
});

export default api;
