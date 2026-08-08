<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { notificationService } from '@/services/notificationService'
import { Bell, Mail, Inbox, XCircle, CheckCircle2, ChevronLeft, ChevronRight, BellRing } from 'lucide-vue-next'

const logs = ref<any[]>([])
const loading = ref(false)
const error = ref('')
const page = ref(1)
const limit = 10
const total = ref(0)
const totalPages = ref(1)

const fetchNotifications = async () => {
  loading.value = true
  error.value = ''
  try {
    const data = await notificationService.list({ page: page.value, limit })
    logs.value = data?.logs ?? []
    total.value = Number(data?.total ?? 0)
    totalPages.value = Math.max(Number(data?.totalPages ?? 1), 1)
  } catch (err) {
    error.value = 'Failed to load notifications'
    logs.value = []
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchNotifications()
})

const goToPage = (p: number) => {
  if (p < 1 || p > totalPages.value || p === page.value) return
  page.value = p
  fetchNotifications()
}

const sentCount = computed(() => logs.value.filter((log) => log.status === 'sent').length)
const failedCount = computed(() => logs.value.filter((log) => log.status === 'failed').length)

const formatDate = (row: any): string => {
  const raw = row?.createdAt ?? row?.created_at ?? null
  if (!raw) return '-'
  const date = new Date(raw)
  if (isNaN(date.getTime())) return '-'
  return date.toLocaleString('id-ID', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const channelInfo = (channel: string) => {
  const map: Record<string, { label: string; classes: string; icon: any }> = {
    email: { label: 'Email', classes: 'bg-rose-50 text-rose-700 border-rose-200', icon: Mail },
    inapp: { label: 'In-App', classes: 'bg-indigo-50 text-indigo-700 border-indigo-200', icon: Bell },
    whatsapp: { label: 'WhatsApp', classes: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: BellRing },
  }
  return map[channel] ?? { label: channel || 'Unknown', classes: 'bg-gray-50 text-gray-600 border-gray-200', icon: Bell }
}

const statusInfo = (status: string) => {
  const map: Record<string, { label: string; classes: string }> = {
    sent: { label: 'Sent', classes: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    pending: { label: 'Pending', classes: 'bg-amber-50 text-amber-700 border-amber-200' },
    failed: { label: 'Failed', classes: 'bg-red-50 text-red-700 border-red-200' },
  }
  return map[status] ?? { label: status || 'Unknown', classes: 'bg-gray-50 text-gray-600 border-gray-200' }
}
</script>

<template>
  <div class="space-y-6">
    <!-- Page Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">Notifikasi Ranger</h1>
        <p class="mt-1 text-sm text-gray-500">Riwayat notifikasi untuk semua kanal (email, in-app, WhatsApp, dll).</p>
      </div>
    </div>

    <!-- Summary Stats -->
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div class="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs font-medium text-gray-500 uppercase tracking-wider">Total</p>
            <p class="mt-1 text-2xl font-bold text-gray-900">{{ total }}</p>
          </div>
          <div class="h-10 w-10 rounded-full bg-rose-50 flex items-center justify-center">
            <Inbox class="h-5 w-5 text-rose-500" />
          </div>
        </div>
      </div>
      <div class="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs font-medium text-gray-500 uppercase tracking-wider">Sent</p>
            <p class="mt-1 text-2xl font-bold text-emerald-600">{{ sentCount }}</p>
          </div>
          <div class="h-10 w-10 rounded-full bg-emerald-50 flex items-center justify-center">
            <CheckCircle2 class="h-5 w-5 text-emerald-500" />
          </div>
        </div>
      </div>
      <div class="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs font-medium text-gray-500 uppercase tracking-wider">Gagal</p>
            <p class="mt-1 text-2xl font-bold text-red-600">{{ failedCount }}</p>
          </div>
          <div class="h-10 w-10 rounded-full bg-red-50 flex items-center justify-center">
            <XCircle class="h-5 w-5 text-red-500" />
          </div>
        </div>
      </div>
    </div>

    <!-- Error Alert -->
    <div v-if="error" class="rounded-lg bg-red-50 p-4 border border-red-100">
      <div class="flex">
        <div class="flex-shrink-0">
          <span class="text-red-400">⚠️</span>
        </div>
        <div class="ml-3">
          <h3 class="text-sm font-medium text-red-800">Error loading notifications</h3>
          <div class="mt-2 text-sm text-red-700">
            <p>{{ error }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Content Area -->
    <div class="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <!-- Loading State -->
      <div v-if="loading && logs.length === 0" class="p-12 flex flex-col items-center justify-center text-gray-500">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-rose-600 mb-4"></div>
        <p>Memuat notifikasi...</p>
      </div>

      <!-- Empty State -->
      <div v-else-if="logs.length === 0" class="p-12 flex flex-col items-center justify-center text-center">
        <div class="h-24 w-24 bg-rose-50 rounded-full flex items-center justify-center mb-4">
          <Bell class="h-10 w-10 text-rose-300" />
        </div>
        <h3 class="text-lg font-medium text-gray-900">Belum ada notifikasi</h3>
        <p class="mt-1 text-gray-500 max-w-sm mx-auto">Belum ada log notifikasi untuk akun ini.</p>
      </div>

      <!-- List -->
      <div v-else class="divide-y divide-gray-100">
        <div v-for="log in logs" :key="log.id" class="p-5 hover:bg-gray-50/80 transition-colors">
          <div class="flex items-start justify-between gap-4">
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <h3 class="text-sm font-semibold text-gray-900 truncate">{{ log.subject || 'Tanpa subjek' }}</h3>
                <span
                  :class="channelInfo(log.channel).classes"
                  class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-xs font-medium"
                >
                  <component :is="channelInfo(log.channel).icon" class="w-3.5 h-3.5" />
                  {{ channelInfo(log.channel).label }}
                </span>
                <span
                  :class="statusInfo(log.status).classes"
                  class="px-2.5 py-0.5 rounded-full border text-xs font-medium"
                >
                  {{ statusInfo(log.status).label }}
                </span>
              </div>
              <p class="mt-1.5 text-sm text-gray-500 line-clamp-2">{{ log.body || '-' }}</p>
              <div class="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-400">
                <span v-if="log.recipient" class="truncate max-w-[200px]">Kepada: {{ log.recipient }}</span>
                <span v-if="log.template_code" class="font-mono">{{ log.template_code }}</span>
                <span>{{ formatDate(log) }}</span>
              </div>
              <p v-if="log.status === 'failed' && log.error_message" class="mt-1.5 text-xs text-red-500">
                {{ log.error_message }}
              </p>
            </div>
          </div>
        </div>
      </div>

      <!-- Pagination -->
      <div
        v-if="!loading && logs.length > 0"
        class="px-5 py-3 border-t border-gray-100 flex items-center justify-between gap-4"
      >
        <p class="text-sm text-gray-500">
          Halaman {{ page }} dari {{ totalPages }}
        </p>
        <div class="flex items-center gap-2">
          <button
            @click="goToPage(page - 1)"
            :disabled="page <= 1"
            class="inline-flex items-center px-3 py-1.5 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft class="w-4 h-4 mr-1" />
            Prev
          </button>
          <button
            @click="goToPage(page + 1)"
            :disabled="page >= totalPages"
            class="inline-flex items-center px-3 py-1.5 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            Next
            <ChevronRight class="w-4 h-4 ml-1" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
