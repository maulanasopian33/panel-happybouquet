<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { logService } from '@/services/logService'
import { useToast } from '@/composables/useToast'
import {
  FileText,
  RefreshCw,
  FolderOpen,
  AlertTriangle,
  Search,
  Copy,
  Check,
  Clock,
  Activity,
  Terminal,
  ChevronDown,
  ChevronRight,
  Filter,
  ShieldAlert,
  Globe,
  MonitorSmartphone,
  Server
} from 'lucide-vue-next'

const toast = useToast()

const files = ref<any[]>([])
const activeFile = ref<any>(null)
const entries = ref<any[]>([])
const loadingFiles = ref(false)
const loadingContent = ref(false)
const error = ref('')

// Filter states
const searchQuery = ref('')
const filterLevel = ref('all')
const filterType = ref('all') // 'all' | 'http' | 'server' | 'frontend'
const expandedEntries = ref<Record<number, boolean>>({})
const copiedKey = ref<string | null>(null)

const formatSize = (bytes: number) => `${((Number(bytes) || 0) / 1024).toFixed(1)} KB`

const fetchFiles = async () => {
  loadingFiles.value = true
  error.value = ''
  try {
    const data = await logService.listFiles()
    files.value = data || []
    if (files.value.length > 0 && !activeFile.value) {
      // Buka file log gabungan hari ini secara default
      const defaultFile = files.value.find(f => !f.name.startsWith('error-') && !f.name.startsWith('exceptions-')) || files.value[0]
      openFile(defaultFile)
    }
  } catch (err) {
    error.value = (err as Error).message || 'Gagal memuat daftar file log'
  } finally {
    loadingFiles.value = false
  }
}

const openFile = async (file: any) => {
  activeFile.value = file
  entries.value = []
  expandedEntries.value = {}
  loadingContent.value = true
  error.value = ''
  try {
    const fileKey = file.date || file.name.replace('.log', '')
    const data = await logService.getFile(fileKey)
    entries.value = Array.isArray(data) ? data : []
  } catch (err) {
    error.value = (err as Error).message || 'Gagal memuat isi file log'
  } finally {
    loadingContent.value = false
  }
}

const reload = () => {
  if (activeFile.value) {
    openFile(activeFile.value)
  } else {
    fetchFiles()
  }
}

// ─── KPI / SUMMARY METRICS ─────────────────────────────────────────
const metrics = computed(() => {
  const all = entries.value
  const total = all.length
  let errors = 0
  let warnings = 0
  let totalDuration = 0
  let durationCount = 0

  all.forEach((e) => {
    const isErr = e.level === 'error' || (typeof e.status === 'number' && e.status >= 500)
    const isWarn = e.level === 'warn' || (typeof e.status === 'number' && e.status >= 400 && e.status < 500)
    if (isErr) errors++
    if (isWarn) warnings++
    if (typeof e.durationMs === 'number') {
      totalDuration += e.durationMs
      durationCount++
    }
  })

  const avgLatency = durationCount > 0 ? Math.round(totalDuration / durationCount) : 0

  return {
    total,
    errors,
    warnings,
    avgLatency,
    errorRate: total > 0 ? ((errors / total) * 100).toFixed(1) : '0'
  }
})

// ─── FILTERED ENTRIES ──────────────────────────────────────────────
const filteredEntries = computed(() => {
  return entries.value.filter((entry) => {
    // Level filter
    if (filterLevel.value !== 'all') {
      const entryLevel = (entry.level || '').toLowerCase()
      if (filterLevel.value === 'error') {
        const isErr = entryLevel === 'error' || (entry.status && entry.status >= 500)
        if (!isErr) return false
      } else if (filterLevel.value === 'warn') {
        const isWarn = entryLevel === 'warn' || (entry.status && entry.status >= 400 && entry.status < 500)
        if (!isWarn) return false
      } else if (entryLevel !== filterLevel.value) {
        return false
      }
    }

    // Type filter
    if (filterType.value === 'http' && entry.message !== 'http_request') return false
    if (filterType.value === 'frontend' && entry.source !== 'Frontend') return false
    if (filterType.value === 'server' && (entry.message === 'http_request' || entry.source === 'Frontend')) return false

    // Search query filter (search across message, path, requestId, IP, status)
    if (searchQuery.value) {
      const q = searchQuery.value.toLowerCase().trim()
      const str = JSON.stringify(entry).toLowerCase()
      if (!str.includes(q)) return false
    }

    return true
  })
})

const toggleExpand = (idx: number) => {
  expandedEntries.value[idx] = !expandedEntries.value[idx]
}

const copyToClipboard = async (text: string, key: string) => {
  try {
    await navigator.clipboard.writeText(text)
    copiedKey.value = key
    toast.success('Disalin ke clipboard!', 2000)
    setTimeout(() => {
      if (copiedKey.value === key) copiedKey.value = null
    }, 2000)
  } catch {
    toast.error('Gagal menyalin ke clipboard')
  }
}

// Helper badge colors
const methodStyles: Record<string, string> = {
  GET: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  POST: 'bg-sky-50 text-sky-700 border-sky-200',
  PUT: 'bg-amber-50 text-amber-700 border-amber-200',
  PATCH: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  DELETE: 'bg-rose-50 text-rose-700 border-rose-200',
}

const statusBadge = (status?: number) => {
  if (!status) return 'bg-slate-100 text-slate-700 border-slate-200'
  if (status >= 500) return 'bg-rose-50 text-rose-700 border-rose-200 font-bold'
  if (status >= 400) return 'bg-amber-50 text-amber-700 border-amber-200 font-bold'
  if (status >= 300) return 'bg-blue-50 text-blue-700 border-blue-200 font-bold'
  return 'bg-emerald-50 text-emerald-700 border-emerald-200 font-bold'
}

const latencyColor = (ms?: number) => {
  if (typeof ms !== 'number') return 'text-slate-500'
  if (ms < 100) return 'text-emerald-600'
  if (ms < 500) return 'text-amber-600'
  return 'text-rose-600 font-bold'
}

const levelBadge = (level: string) => {
  switch (level?.toLowerCase()) {
    case 'error':
    case 'fatal':
      return 'bg-rose-100 text-rose-700 border-rose-200'
    case 'warn':
      return 'bg-amber-100 text-amber-700 border-amber-200'
    case 'info':
      return 'bg-sky-100 text-sky-700 border-sky-200'
    case 'debug':
      return 'bg-slate-100 text-slate-600 border-slate-200'
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200'
  }
}

onMounted(fetchFiles)
</script>

<template>
  <div class="space-y-6 animate-fade-in pb-20">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-3xl font-heading font-bold text-slate-900 tracking-tight">System & Access Logs</h1>
        <p class="mt-1 text-sm font-medium text-slate-500">
          Monitoring aktivitas HTTP, performa server, dan error log secara real-time.
        </p>
      </div>
      <div class="flex items-center gap-3">
        <button
          @click="reload"
          :disabled="loadingFiles || loadingContent"
          class="inline-flex items-center justify-center px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-linear-to-r from-rose-500 to-rose-600 hover:shadow-glow-rose transition-all active:scale-95 border border-rose-400/30 disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw :class="['w-4 h-4 mr-2', (loadingFiles || loadingContent) && 'animate-spin']" />
          {{ loadingContent ? 'Memuat...' : 'Refresh Log' }}
        </button>
      </div>
    </div>

    <!-- KPI / Metric Cards -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
      <!-- Total Logs -->
      <div class="glass p-5 rounded-2xl border border-white/60 shadow-xs">
        <div class="flex items-center justify-between">
          <span class="text-xs font-black uppercase tracking-wider text-slate-400">Total Log Entries</span>
          <div class="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
            <Activity class="w-4 h-4" />
          </div>
        </div>
        <p class="text-2xl font-bold font-heading text-slate-900 mt-2">{{ metrics.total.toLocaleString('id-ID') }}</p>
        <span class="text-[11px] font-medium text-slate-400 mt-1 block">Terekam di file aktif</span>
      </div>

      <!-- Errors -->
      <div class="glass p-5 rounded-2xl border border-white/60 shadow-xs">
        <div class="flex items-center justify-between">
          <span class="text-xs font-black uppercase tracking-wider text-slate-400">Errors (5xx)</span>
          <div class="w-8 h-8 rounded-lg flex items-center justify-center" :class="metrics.errors > 0 ? 'bg-rose-100 text-rose-600' : 'bg-slate-100 text-slate-400'">
            <AlertTriangle class="w-4 h-4" />
          </div>
        </div>
        <div class="flex items-baseline gap-2 mt-2">
          <p class="text-2xl font-bold font-heading" :class="metrics.errors > 0 ? 'text-rose-600' : 'text-slate-900'">
            {{ metrics.errors }}
          </p>
          <span v-if="metrics.total > 0" class="text-xs font-bold text-slate-400">({{ metrics.errorRate }}%)</span>
        </div>
        <span class="text-[11px] font-medium" :class="metrics.errors > 0 ? 'text-rose-500 font-bold' : 'text-slate-400'">
          {{ metrics.errors > 0 ? 'Perlu perhatian segera' : 'Kondisi server prima' }}
        </span>
      </div>

      <!-- Warnings -->
      <div class="glass p-5 rounded-2xl border border-white/60 shadow-xs">
        <div class="flex items-center justify-between">
          <span class="text-xs font-black uppercase tracking-wider text-slate-400">Warnings (4xx)</span>
          <div class="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <ShieldAlert class="w-4 h-4" />
          </div>
        </div>
        <p class="text-2xl font-bold font-heading text-slate-900 mt-2">{{ metrics.warnings }}</p>
        <span class="text-[11px] font-medium text-slate-400 mt-1 block">Bad request / Auth rejected</span>
      </div>

      <!-- Avg Latency -->
      <div class="glass p-5 rounded-2xl border border-white/60 shadow-xs">
        <div class="flex items-center justify-between">
          <span class="text-xs font-black uppercase tracking-wider text-slate-400">Avg Latency</span>
          <div class="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Clock class="w-4 h-4" />
          </div>
        </div>
        <p class="text-2xl font-bold font-heading text-slate-900 mt-2">
          {{ metrics.avgLatency }} <span class="text-sm font-normal text-slate-400">ms</span>
        </p>
        <span class="text-[11px] font-medium text-slate-400 mt-1 block">Waktu proses rata-rata API</span>
      </div>
    </div>

    <!-- Error Alert -->
    <div v-if="error" class="rounded-2xl bg-rose-50 p-4 border border-rose-200">
      <div class="flex items-center gap-3">
        <AlertTriangle class="w-5 h-5 text-rose-500 shrink-0" />
        <p class="text-sm font-medium text-rose-700">{{ error }}</p>
      </div>
    </div>

    <!-- Main Layout: Sidebar File List & Log Viewer -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      
      <!-- Left Column: File List (4 cols) -->
      <div class="lg:col-span-4 glass rounded-3xl overflow-hidden border border-white/60 shadow-soft">
        <div class="px-5 py-4 border-b border-slate-200/50 bg-white/40 flex items-center justify-between">
          <h2 class="text-xs font-black uppercase tracking-widest text-slate-500 flex items-center gap-2">
            <FolderOpen class="w-4 h-4 text-rose-500" />
            Berkas Log Server
          </h2>
          <span class="text-[11px] font-bold text-slate-400">{{ files.length }} file</span>
        </div>

        <div v-if="loadingFiles" class="p-12 flex flex-col items-center justify-center text-slate-500">
          <RefreshCw class="w-6 h-6 animate-spin text-rose-500 mb-2" />
          <p class="text-xs font-medium">Memuat berkas...</p>
        </div>

        <div v-else-if="files.length === 0" class="p-10 text-center text-sm font-medium text-slate-400">
          Tidak ada berkas log yang ditemukan.
        </div>

        <ul v-else class="divide-y divide-slate-100 max-h-[72vh] overflow-y-auto">
          <li v-for="file in files" :key="file.name">
            <button
              @click="openFile(file)"
              :class="[
                'w-full flex items-center justify-between gap-3 px-5 py-3.5 text-left transition-all cursor-pointer',
                activeFile && activeFile.name === file.name
                  ? 'bg-rose-50/70 border-l-4 border-rose-500'
                  : 'border-l-4 border-transparent hover:bg-white/60'
              ]"
            >
              <div class="flex items-center gap-3 min-w-0">
                <div
                  :class="[
                    'w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-xs',
                    file.name.startsWith('error-')
                      ? 'bg-rose-100 text-rose-600'
                      : file.name.startsWith('exceptions-')
                      ? 'bg-red-100 text-red-600'
                      : 'bg-slate-100 text-slate-600'
                  ]"
                >
                  <AlertTriangle v-if="file.name.startsWith('error-') || file.name.startsWith('exceptions-')" class="w-4 h-4" />
                  <FileText v-else class="w-4 h-4" />
                </div>
                <div class="min-w-0">
                  <span
                    :class="[
                      'text-xs font-bold truncate block',
                      activeFile && activeFile.name === file.name ? 'text-rose-700' : 'text-slate-800'
                    ]"
                  >
                    {{ file.name }}
                  </span>
                  <span class="text-[10px] text-slate-400 block mt-0.5">
                    {{ file.name.startsWith('error-') ? 'Error log harian' : 'Combined access log' }}
                  </span>
                </div>
              </div>
              <span class="text-[10px] font-bold text-slate-400 bg-white/60 px-2 py-0.5 rounded-md border border-slate-200/50 shrink-0">
                {{ formatSize(file.size) }}
              </span>
            </button>
          </li>
        </ul>
      </div>

      <!-- Right Column: Content, Filter & Viewer (8 cols) -->
      <div class="lg:col-span-8 space-y-4">
        
        <!-- Filter Bar -->
        <div class="glass p-4 rounded-2xl flex flex-col md:flex-row gap-3 items-center justify-between border border-white/60 shadow-xs">
          <!-- Search Box -->
          <div class="relative w-full md:w-72">
            <Search class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              v-model="searchQuery"
              type="text"
              placeholder="Cari path, request ID, IP, pesan..."
              class="w-full pl-9 pr-3 py-2 bg-white/70 border border-slate-200/60 text-slate-900 placeholder-slate-400 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 text-xs font-medium"
            />
          </div>

          <!-- Filter Group -->
          <div class="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <!-- Type Selector -->
            <select
              v-model="filterType"
              class="px-3 py-2 bg-white/80 border border-slate-200/60 text-slate-800 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-rose-500/20 cursor-pointer shadow-xs"
            >
              <option value="all">Semua Kategori</option>
              <option value="http">🌐 HTTP Access</option>
              <option value="server">⚙️ Server Events</option>
              <option value="frontend">📱 Frontend Logs</option>
            </select>

            <!-- Level Selector -->
            <select
              v-model="filterLevel"
              class="px-3 py-2 bg-white/80 border border-slate-200/60 text-slate-800 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-rose-500/20 cursor-pointer shadow-xs"
            >
              <option value="all">Semua Level</option>
              <option value="error">🔴 Error Only</option>
              <option value="warn">🟡 Warning</option>
              <option value="info">🔵 Info</option>
              <option value="debug">⚪ Debug</option>
            </select>
          </div>
        </div>

        <!-- Log Viewer Container -->
        <div class="glass rounded-3xl overflow-hidden border border-white/60 shadow-soft">
          <!-- Active File Banner -->
          <div class="px-6 py-4 border-b border-slate-200/50 bg-white/40 flex items-center justify-between">
            <div class="flex items-center gap-2 min-w-0">
              <Terminal class="w-4 h-4 text-slate-500" />
              <h2 class="text-xs font-black uppercase tracking-wider text-slate-700 truncate">
                {{ activeFile ? activeFile.name : 'Pilih Berkas Log' }}
              </h2>
            </div>
            <span v-if="activeFile" class="text-xs font-bold text-slate-500">
              Menampilkan {{ filteredEntries.length }} dari {{ entries.length }} entri
            </span>
          </div>

          <!-- Empty File Selection -->
          <div v-if="!activeFile && !loadingContent" class="p-16 text-center">
            <div class="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4 text-slate-400">
              <FileText class="w-8 h-8" />
            </div>
            <h3 class="text-base font-bold text-slate-800">Belum Ada Berkas Dipilih</h3>
            <p class="text-xs text-slate-500 mt-1">Pilih salah satu berkas log dari daftar sebelah kiri.</p>
          </div>

          <!-- Loading Content -->
          <div v-else-if="loadingContent" class="p-16 text-center text-slate-500">
            <RefreshCw class="w-8 h-8 animate-spin text-rose-500 mx-auto mb-3" />
            <p class="text-xs font-bold text-slate-600">Membaca dan mem-parsing berkas log...</p>
          </div>

          <!-- Empty Entries -->
          <div v-else-if="filteredEntries.length === 0" class="p-16 text-center text-slate-400">
            <AlertTriangle class="w-8 h-8 mx-auto mb-2 text-slate-300" />
            <p class="text-xs font-medium">Tidak ada entri log yang cocok dengan filter.</p>
          </div>

          <!-- Log Entries List -->
          <div v-else class="max-h-[72vh] overflow-y-auto divide-y divide-slate-100">
            <div
              v-for="(entry, index) in filteredEntries"
              :key="index"
              class="p-4 hover:bg-white/50 transition-colors"
            >
              <!-- ─── 1. HTTP REQUEST LOG ITEM ───────────────────────── -->
              <div v-if="entry.message === 'http_request'" class="space-y-2">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex items-center gap-2 min-w-0">
                    <!-- Method -->
                    <span
                      :class="[
                        'px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider border',
                        methodStyles[entry.method] || 'bg-slate-100 text-slate-700 border-slate-200'
                      ]"
                    >
                      {{ entry.method }}
                    </span>

                    <!-- Path -->
                    <span class="text-xs font-bold text-slate-900 font-mono truncate">
                      {{ entry.path }}
                    </span>

                    <!-- Status Code -->
                    <span
                      :class="[
                        'px-2 py-0.5 rounded-md text-[10px] border tracking-wider',
                        statusBadge(entry.status)
                      ]"
                    >
                      {{ entry.status }}
                    </span>

                    <!-- Latency -->
                    <span class="text-xs font-bold" :class="latencyColor(entry.durationMs)">
                      {{ entry.durationMs }}ms
                    </span>
                  </div>

                  <!-- Right Info (Timestamp & Expand Button) -->
                  <div class="flex items-center gap-2 shrink-0">
                    <span class="text-[10px] font-mono text-slate-400">
                      {{ entry.timestamp ? new Date(entry.timestamp).toLocaleTimeString('id-ID') : '-' }}
                    </span>
                    <button
                      @click="toggleExpand(index)"
                      class="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
                      title="Lihat Detail"
                    >
                      <ChevronDown v-if="expandedEntries[index]" class="w-4 h-4" />
                      <ChevronRight v-else class="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <!-- Expanded Details for HTTP Request -->
                <div v-if="expandedEntries[index]" class="mt-3 p-3.5 bg-slate-900 text-slate-200 rounded-xl text-xs font-mono space-y-2">
                  <div class="flex items-center justify-between pb-2 border-b border-slate-800 text-[11px] text-slate-400">
                    <span>X-Request-Id: {{ entry.requestId || '-' }}</span>
                    <button
                      v-if="entry.requestId"
                      @click="copyToClipboard(entry.requestId, `req-${index}`)"
                      class="text-rose-400 hover:text-rose-300 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Check v-if="copiedKey === `req-${index}`" class="w-3 h-3 text-emerald-400" />
                      <Copy v-else class="w-3 h-3" />
                      {{ copiedKey === `req-${index}` ? 'Disalin' : 'Salin ID' }}
                    </button>
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-300">
                    <div><span class="text-slate-500">IP:</span> {{ entry.ip || '-' }}</div>
                    <div><span class="text-slate-500">User:</span> {{ entry.userId ? `User #${entry.userId} (${entry.role || 'user'})` : 'Guest / Anonim' }}</div>
                    <div><span class="text-slate-500">Bytes Out:</span> {{ entry.bytes ? `${entry.bytes} B` : '-' }}</div>
                    <div class="sm:col-span-2 truncate"><span class="text-slate-500">User-Agent:</span> {{ entry.userAgent || '-' }}</div>
                  </div>
                </div>
              </div>

              <!-- ─── 2. FRONTEND CLIENT LOG ITEM ────────────────────── -->
              <div v-else-if="entry.source === 'Frontend'" class="space-y-2">
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-2">
                    <span class="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-purple-50 text-purple-700 border border-purple-200">
                      📱 Storefront Client
                    </span>
                    <span class="px-2 py-0.5 rounded-md text-[10px] font-black uppercase border" :class="levelBadge(entry.level)">
                      {{ entry.level }}
                    </span>
                    <span class="text-xs font-bold text-slate-800 truncate">{{ entry.message }}</span>
                  </div>
                  <span class="text-[10px] font-mono text-slate-400">
                    {{ entry.timestamp ? new Date(entry.timestamp).toLocaleTimeString('id-ID') : '-' }}
                  </span>
                </div>
                <div v-if="entry.stack" class="p-3 bg-slate-900 text-rose-300 rounded-xl text-xs font-mono overflow-x-auto">
                  <pre class="whitespace-pre-wrap">{{ entry.stack }}</pre>
                </div>
              </div>

              <!-- ─── 3. ERROR & EXCEPTION LOG ITEM ───────────────────── -->
              <div v-else-if="entry.level === 'error' || entry.stack" class="space-y-2">
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-2">
                    <span class="px-2 py-0.5 rounded-md text-[10px] font-black uppercase border" :class="levelBadge('error')">
                      ERROR
                    </span>
                    <span class="text-xs font-bold text-rose-700">{{ entry.message }}</span>
                  </div>
                  <button
                    v-if="entry.stack"
                    @click="copyToClipboard(entry.stack, `stack-${index}`)"
                    class="text-xs text-rose-600 hover:text-rose-700 inline-flex items-center gap-1 font-bold cursor-pointer"
                  >
                    <Check v-if="copiedKey === `stack-${index}`" class="w-3.5 h-3.5 text-emerald-600" />
                    <Copy v-else class="w-3.5 h-3.5" />
                    {{ copiedKey === `stack-${index}` ? 'Disalin' : 'Salin Trace' }}
                  </button>
                </div>
                <div v-if="entry.stack" class="p-3.5 bg-slate-900 text-rose-300 rounded-xl text-xs font-mono overflow-x-auto">
                  <pre class="whitespace-pre-wrap break-words">{{ entry.stack }}</pre>
                </div>
              </div>

              <!-- ─── 4. GENERAL SERVER LOG ITEM ──────────────────────── -->
              <div v-else class="space-y-1.5">
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-2 min-w-0">
                    <span class="px-2 py-0.5 rounded-md text-[10px] font-black uppercase border" :class="levelBadge(entry.level)">
                      {{ entry.level || 'INFO' }}
                    </span>
                    <span class="text-xs font-medium text-slate-800 break-words">{{ entry.message }}</span>
                  </div>
                  <span class="text-[10px] font-mono text-slate-400 shrink-0">
                    {{ entry.timestamp ? new Date(entry.timestamp).toLocaleTimeString('id-ID') : '-' }}
                  </span>
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>
