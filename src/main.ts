import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import VueApexCharts from 'vue3-apexcharts'

import './assets/css/main.css'

// Global Fetch Interceptor:
//  1. Menambahkan credentials ('include' / same-origin) agar cookie httpOnly terkirim.
//  2. Menambahkan header X-Requested-With pada semua request ke /api (proteksi CSRF backend).
//  3. Menangani 401 hanya untuk request API — hapus session dan redirect ke login.
const originalFetch = window.fetch;
const isApiRequest = (url: unknown): boolean => {
  const str = typeof url === 'string' ? url : String(url);
  return str.startsWith('/api/') || str.includes('/api/');
};
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' || input instanceof URL ? String(input) : input.url;
  const isApi = isApiRequest(url);

  const options: RequestInit = { ...(init ?? {}) };
  if (isApi) {
    const headers = new Headers(options.headers ?? {});
    if (!headers.has('X-Requested-With')) {
      headers.set('X-Requested-With', 'XMLHttpRequest');
    }
    options.headers = headers;
    // Cookie httpOnly perlu dikirim bersama request API (same-origin via proxy Vite).
    options.credentials = options.credentials ?? 'include';
  }

  const response = await originalFetch(input, options);
  if (response.status === 401 && isApi) {
    localStorage.removeItem('user');
    sessionStorage.removeItem('analytics_session_id');
    window.location.href = '/login';
  }
  return response;
};

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(VueApexCharts)

app.mount('#app')
