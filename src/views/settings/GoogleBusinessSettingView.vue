<template>
  <div class="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
    <div class="mb-8">
      <h1 class="text-2xl font-bold text-slate-900">Google Business Profile</h1>
      <p class="mt-2 text-sm text-slate-500">
        Kelola integrasi Google Business Profile — lokasi, ulasan, postingan, foto, dan insight performa.
      </p>
    </div>

    <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-lg font-semibold text-slate-800 flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-blue-500"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          Status Akun Google Business
        </h3>
        <span v-if="loading" class="text-sm text-slate-500">Mengecek status...</span>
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
              <p class="text-sm text-slate-500 mb-1">Email Akun</p>
              <p class="font-medium text-slate-800">{{ status.google_account_email || '-' }}</p>
            </div>
            <div>
              <p class="text-sm text-slate-500 mb-1">Terakhir Diperbarui</p>
              <p class="font-medium text-slate-800">{{ formatDate(status.updated_at) }}</p>
            </div>
          </div>
        </div>

        <div v-else class="bg-amber-50 rounded-lg p-4 border border-amber-100 mb-6">
          <p class="text-sm text-amber-800">
            Belum ada akun Google Business yang terhubung. Hubungkan akun untuk mulai mengelola profil bisnis Anda di Google Maps & Search.
          </p>
        </div>

        <div class="flex gap-3">
          <button
            @click="connectGoogle"
            :disabled="isConnecting"
            class="flex items-center gap-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 px-5 py-2.5 rounded-lg font-medium transition-colors disabled:opacity-70"
          >
            <svg v-if="isConnecting" class="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <svg v-else width="18" height="18" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
            {{ status.connected ? 'Hubungkan Ulang Akun' : 'Hubungkan dengan Google Business' }}
          </button>

          <button
            v-if="status.connected"
            @click="disconnectGoogle"
            :disabled="isDisconnecting"
            class="flex items-center gap-2 bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 px-5 py-2.5 rounded-lg font-medium transition-colors disabled:opacity-70"
          >
            <svg v-if="isDisconnecting" class="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Putuskan Koneksi
          </button>
        </div>
      </div>
    </div>

    <div class="mt-8 bg-blue-50 border border-blue-100 rounded-xl p-5">
      <h4 class="flex items-center gap-2 text-sm font-semibold text-blue-900 mb-2">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
        Informasi Integrasi
      </h4>
      <ul class="list-disc list-inside text-sm text-blue-800 space-y-1.5 ml-1">
        <li>Akun Google yang terhubung harus memiliki akses <strong>Google Business Profile Manager</strong>.</li>
        <li>Token akses akan <strong>otomatis diperbarui</strong> oleh sistem sehingga Anda tidak perlu login ulang.</li>
        <li>Foto diambil sekali per lokasi dan di-cache untuk menghindari rate limit Google API.</li>
        <li>Peta menggunakan Leaflet + OpenStreetMap (gratis, tanpa API key Google Maps).</li>
      </ul>
    </div>

    <!-- Quota Dashboard -->
    <div class="mt-8">
      <GoogleQuotaCard />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { googleBusinessService } from '@/services/googleBusinessService'
import GoogleQuotaCard from '@/components/google-business/GoogleQuotaCard.vue'

const loading = ref(true)
const isConnecting = ref(false)
const isDisconnecting = ref(false)
const status = ref<any>({ connected: false })

const formatDate = (dateString: string) => {
  if (!dateString) return '-'
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(dateString))
}

const fetchStatus = async () => {
  try {
    loading.value = true
    status.value = await googleBusinessService.getStatus()
  } catch (error) {
    console.error('Failed to fetch GBP status:', error)
  } finally {
    loading.value = false
  }
}

const connectGoogle = async () => {
  try {
    isConnecting.value = true
    const data = await googleBusinessService.getConnectUrl()
    if (data.url) {
      window.location.href = data.url
    }
  } catch (error) {
    console.error('Failed to get Auth URL:', error)
    alert('Gagal menghubungkan ke Google Business. Silakan coba lagi.')
  } finally {
    isConnecting.value = false
  }
}

const disconnectGoogle = async () => {
  if (!confirm('Putuskan koneksi Google Business?')) return
  try {
    isDisconnecting.value = true
    await googleBusinessService.disconnect()
    await fetchStatus()
  } catch (error) {
    console.error('Failed to disconnect:', error)
  } finally {
    isDisconnecting.value = false
  }
}

onMounted(async () => {
  // Handle callback dari OAuth redirect
  const urlParams = new URLSearchParams(window.location.search)
  const code = urlParams.get('code')
  if (code) {
    try {
      await googleBusinessService.handleCallback(code)
      window.history.replaceState({}, document.title, window.location.pathname)
    } catch (e) {
      console.error('Callback error:', e)
    }
  }
  await fetchStatus()
})
</script>
