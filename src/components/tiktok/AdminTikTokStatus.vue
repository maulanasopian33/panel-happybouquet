<template>
  <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
    <div class="flex items-center justify-between mb-4">
      <h3 class="text-lg font-semibold text-slate-800 flex items-center gap-2">
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-music text-pink-500"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>
        Status Akun TikTok Global
      </h3>
      
      <span v-if="loading" class="text-sm text-slate-500">Checking status...</span>
      <span v-else-if="status.connected" class="inline-flex items-center gap-1.5 py-1 px-3 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
        <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
        Terhubung
      </span>
      <span v-else class="inline-flex items-center gap-1.5 py-1 px-3 rounded-full text-xs font-medium bg-rose-100 text-rose-700">
        <span class="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
        Belum Terhubung
      </span>
    </div>

    <div v-if="!loading">
      <div v-if="status.connected" class="bg-slate-50 rounded-lg p-4 border border-slate-100 mb-6">
        <div class="grid grid-cols-2 gap-4">
          <div>
            <p class="text-sm text-slate-500 mb-1">Akun Terhubung</p>
            <p class="font-medium text-slate-800">{{ status.username || 'Unknown' }}</p>
          </div>
          <div>
            <p class="text-sm text-slate-500 mb-1">Terakhir Diperbarui</p>
            <p class="font-medium text-slate-800">{{ formatDate(status.updated_at) }}</p>
          </div>
        </div>
      </div>
      
      <div v-else class="bg-amber-50 rounded-lg p-4 border border-amber-100 mb-6">
        <p class="text-sm text-amber-800">
          Saat ini tidak ada akun TikTok yang terhubung. Seluruh pengguna tidak akan dapat menggunakan fitur posting video hingga Admin menautkan akun resmi platform.
        </p>
      </div>

      <div class="flex gap-3">
        <button 
          @click="connectTiktok" 
          :disabled="isConnecting"
          class="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-lg font-medium transition-colors disabled:opacity-70"
        >
          <svg v-if="isConnecting" class="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span v-else>{{ status.connected ? 'Hubungkan Ulang Akun' : 'Hubungkan dengan TikTok' }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const loading = ref(true);
const isConnecting = ref(false);
const status = ref({
  connected: false,
  username: '',
  updated_at: ''
});

const formatDate = (dateString: string) => {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(date);
};

const fetchStatus = async () => {
  try {
    loading.value = true;
    const token = localStorage.getItem('token');
    const response = await fetch(`${API_URL}/tiktok/admin/status`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    if (response.ok) {
      const data = await response.json();
      if (data.success) {
        status.value = data.data;
      }
    }
  } catch (error) {
    console.error('Failed to fetch TikTok status:', error);
  } finally {
    loading.value = false;
  }
};

const connectTiktok = async () => {
  try {
    isConnecting.value = true;
    const token = localStorage.getItem('token');
    const response = await fetch(`${API_URL}/tiktok/admin/connect`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    if (response.ok) {
      const data = await response.json();
      if (data.success && data.url) {
        // Redirect to TikTok OAuth
        window.location.href = data.url;
      }
    }
  } catch (error) {
    console.error('Failed to get Auth URL:', error);
    alert('Gagal menghubungkan ke TikTok. Silakan coba lagi.');
  } finally {
    isConnecting.value = false;
  }
};

onMounted(() => {
  fetchStatus();
  
  // Check if returning from mock callback
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('mock_callback') === 'true') {
    handleMockCallback();
  }
});

const handleMockCallback = async () => {
  try {
    const token = localStorage.getItem('token');
    const response = await fetch(`${API_URL}/tiktok/admin/callback`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (response.ok) {
      // Remove query param
      window.history.replaceState({}, document.title, window.location.pathname);
      await fetchStatus();
    }
  } catch (error) {
    console.error('Failed to handle callback:', error);
  }
};
</script>
