<template>
  <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
    <div class="flex items-center justify-between mb-4">
      <h3 class="text-lg font-semibold text-slate-800 flex items-center gap-2">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-violet-500"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>
        Quota API Harian
      </h3>
      <div class="flex items-center gap-2">
        <span class="text-xs text-slate-400">{{ quota?.date || '-' }}</span>
        <button @click="loadQuota" :disabled="loading" class="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-medium transition-colors">
          {{ loading ? '...' : 'Refresh' }}
        </button>
      </div>
    </div>

    <div v-if="loading && !quota" class="text-center py-6 text-sm text-slate-500">Memuat data quota...</div>

    <div v-else-if="quota">
      <!-- Summary -->
      <div class="grid grid-cols-3 gap-3 mb-5">
        <div class="bg-slate-50 rounded-lg p-3 text-center">
          <p class="text-xs text-slate-500 mb-1">Total Request</p>
          <p class="text-xl font-bold text-slate-900">{{ formatNumber(quota.totalCalls) }}</p>
        </div>
        <div class="bg-rose-50 rounded-lg p-3 text-center">
          <p class="text-xs text-slate-500 mb-1">Error</p>
          <p class="text-xl font-bold text-rose-600">{{ formatNumber(quota.totalErrors) }}</p>
        </div>
        <div class="bg-amber-50 rounded-lg p-3 text-center">
          <p class="text-xs text-slate-500 mb-1">Rate Limited (429)</p>
          <p class="text-xl font-bold text-amber-600">{{ formatNumber(quota.totalRateLimited) }}</p>
        </div>
      </div>

      <!-- Per-API Quota Bars -->
      <div class="space-y-4">
        <div v-for="api in quota.apis" :key="api.apiName" class="border border-slate-100 rounded-lg p-4">
          <div class="flex items-center justify-between mb-2">
            <div>
              <p class="text-sm font-semibold text-slate-800">{{ api.label }}</p>
              <p class="text-xs text-slate-400 font-mono">{{ api.apiName }}</p>
            </div>
            <div class="text-right">
              <p class="text-sm font-bold" :class="getStatusColor(api.usagePercent)">
                {{ formatNumber(api.used) }} / {{ formatNumber(api.limit) }}
              </p>
              <p class="text-xs text-slate-400">sisa {{ formatNumber(api.remaining) }}</p>
            </div>
          </div>

          <!-- Progress Bar -->
          <div class="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
            <div
              class="h-full rounded-full transition-all duration-500"
              :class="getBarColor(api.usagePercent)"
              :style="{ width: `${Math.min(api.usagePercent, 100)}%` }"
            ></div>
          </div>

          <div class="flex items-center justify-between mt-1.5">
            <span class="text-xs" :class="getStatusColor(api.usagePercent)">{{ api.usagePercent }}% terpakai</span>
            <span class="text-xs text-slate-400">Limit: {{ formatNumber(api.perMinuteLimit) }}/menit</span>
          </div>

          <!-- Top Endpoints (expandable) -->
          <div v-if="api.topEndpoints.length" class="mt-3">
            <button @click="api._showEndpoints = !api._showEndpoints" class="text-xs text-slate-500 hover:text-slate-700 flex items-center gap-1">
              <svg :class="api._showEndpoints ? 'rotate-90' : ''" class="w-3 h-3 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>
              {{ api.topEndpoints.length }} endpoint aktif
            </button>
            <div v-if="api._showEndpoints" class="mt-2 space-y-1">
              <div v-for="ep in api.topEndpoints" :key="ep.endpoint" class="flex items-center justify-between text-xs bg-slate-50 rounded px-2 py-1">
                <span class="font-mono text-slate-600 truncate max-w-[60%]">{{ ep.endpoint }}</span>
                <span class="text-slate-500">{{ ep.calls }}x</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Actions -->
      <div class="mt-4 flex items-center justify-between">
        <p class="text-xs text-slate-400">Terakhir diperbarui: {{ formatTime(quota.timestamp) }}</p>
        <button @click="handleReset" class="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-medium text-slate-600 transition-colors">
          Reset Counter
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { googleBusinessService } from '@/services/googleBusinessService'

const loading = ref(true)
const quota = ref<any>(null)

const formatNumber = (n: number) => new Intl.NumberFormat('id-ID').format(n)
const formatTime = (ts: string) => ts ? new Intl.DateTimeFormat('id-ID', { timeStyle: 'medium' }).format(new Date(ts)) : '-'

const getStatusColor = (percent: number) => {
  if (percent >= 90) return 'text-red-600'
  if (percent >= 70) return 'text-amber-600'
  return 'text-emerald-600'
}

const getBarColor = (percent: number) => {
  if (percent >= 90) return 'bg-red-500'
  if (percent >= 70) return 'bg-amber-500'
  return 'bg-emerald-500'
}

const loadQuota = async () => {
  loading.value = true
  try {
    const data = await googleBusinessService.getQuota()
    // Add _showEndpoints flag to each api
    if (data.apis) {
      data.apis.forEach((api: any) => { api._showEndpoints = false })
    }
    quota.value = data
  } catch (e) {
    console.error('Failed to load quota:', e)
  } finally {
    loading.value = false
  }
}

const handleReset = async () => {
  if (!confirm('Reset counter quota? Ini tidak akan menghapus data dari Google, hanya reset tracker lokal.')) return
  try {
    await googleBusinessService.resetQuota()
    await loadQuota()
  } catch (e) {
    console.error('Failed to reset quota:', e)
  }
}

onMounted(loadQuota)
</script>
