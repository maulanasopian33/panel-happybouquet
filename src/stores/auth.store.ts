import { defineStore } from 'pinia';
import apiClient from '@/lib/axios';

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  phone?: string;
  address?: string;
}

interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
}

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => {
    let user: User | null = null;
    try {
      const storedUser = localStorage.getItem('user');
      if (storedUser) user = JSON.parse(storedUser);
    } catch (e) {
      localStorage.removeItem('user');
    }

    return {
      user,
      loading: false,
      error: null
    };
  },

  getters: {
    // Sesi dipegang cookie httpOnly; tanpa token di state/localStorage.
    isLoggedIn: (state): boolean => !!state.user,
    isAdmin: (state): boolean => {
      if (!state.user) return false;
      const role = state.user.role.toLowerCase();
      return role === 'admin' || role === 'super_admin' || role === 'super admin';
    }
  },

  actions: {
    setSession(user: User) {
      this.user = user;
      this.error = null;
      localStorage.setItem('user', JSON.stringify(user));
    },

    clearSession() {
      this.user = null;
      this.error = null;
      localStorage.removeItem('user');
    },

    async login(credentials: { email: string; password: string }) {
      this.loading = true;
      this.error = null;
      try {
        const response = await apiClient.post('/auth/login', credentials);
        const { user } = response.data.data;
        this.setSession(user);
        return response.data.data;
      } catch (err: any) {
        const message = err.response?.data?.message || err.response?.data?.error?.message || 'Login failed';
        this.error = message;
        this.clearSession();
        throw new Error(message);
      } finally {
        this.loading = false;
      }
    },

    async logout() {
      this.loading = true;
      try {
        await apiClient.post('/auth/logout');
      } catch (e) {
        // Suppress API logout errors as we always clear session client-side
      } finally {
        this.clearSession();
        this.loading = false;
      }
    },

    async verifySession() {
      try {
        const response = await apiClient.get('/auth/me');
        const user = response.data.data;
        this.user = user;
        localStorage.setItem('user', JSON.stringify(user));
        return user;
      } catch (err) {
        this.clearSession();
        return null;
      }
    }
  }
});
