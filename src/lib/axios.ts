import axios from 'axios';
import type { InternalAxiosRequestConfig, AxiosResponse } from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  withCredentials: true, // kirim cookie httpOnly
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest', // proteksi CSRF backend
  }
});

// Request Interceptor: tidak lagi menyuntik Bearer dari localStorage —
// sesi dipegang cookie httpOnly (dual-mode backend tetap menerima Bearer bila ada).
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    return config;
  },
  (error: any) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Handle 401 (Session Expired) globally
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  (error: any) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('user');
      sessionStorage.removeItem('analytics_session_id');

      // Redirect to login page
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default apiClient;
