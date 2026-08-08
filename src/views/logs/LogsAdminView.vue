<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { logService } from '@/services/logService'
import { FileText, RefreshCw, FolderOpen, AlertTriangle } from 'lucide-vue-next'

const files = ref<any[]>([])
const activeFile = ref<any>(null)
const entries = ref<any[]>([])
const loadingFiles = ref(false)
const loadingContent = ref(false)
const error = ref('')

const formatSize = (bytes: number) => `${((Number(bytes) || 0) / 1024).toFixed(1)} KB`

const levelStyles: Record<string, string> = {
  error: 'bg-rose-100 text-rose-700 border-rose-200',
  warn: 'bg-amber-100 text-amber-700 border-amber-200',
  info: 'bg-sky-100 text-sky-700 border-sky-200',
  debug: 'bg-gray-100 text-gray-600 border-gray-200',
  fatal: 'bg-red-100 text-red-700 border-red-200'
}

const levelBadgeClass = (level: string) =>
  levelStyles[level] || 'bg-gray-100 text-gray-600 border-gray-200'

const isStructured = (entry: any) =>
  entry !== null && typeof entry === 'object' && typeof entry.level === 'string'

const renderBody = (entry: any) => {
  const msg = entry.message
  if (typeof msg === 'string') return msg
  return msg === undefined ? JSON.stringify(entry, null, 2) : JSON.stringify(msg, null, 2)
}

const fetchFiles = async () => {
  loadingFiles.value = true
  error.value = ''
  try {
    files.value = (await logService.listFiles()) || []
  } catch (err) {
    error.value = (err as Error).message || 'Failed to load log files'
  } finally {
    loadingFiles.value = false
  }
}

const openFile = async (file: any) => {
  activeFile.value = file
  entries.value = []
  loadingContent.value = true
  error.value = ''
  try {
    entries.value = (await logService.getFile(file.date || file.name)) || []
  } catch (err) {
    error.value = (err as Error).message || 'Failed to load log content'
  } finally {
    loadingContent.value = false
  }
}

const reload = () => {
  fetchFiles()
  if (activeFile.value) {
    openFile(activeFile.value)
  }
}

onMounted(fetchFiles)
</script>

<template>
  <div class="space-y-6">
    <!-- Page Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">Logs Admin</h1>
        <p class="mt-1 text-sm text-gray-500">Lihat dan periksa file log server.</p>
      </div>
      <button
        @click="reload"
        class="inline-flex items-center justify-center px-4 py-2.5 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-rose-500 transition-all hover:shadow-lg hover:shadow-rose-500/20"
      >
        <RefreshCw :class="['w-5 h-5 mr-2', (loadingFiles || loadingContent) && 'animate-spin']" />
        Muat Ulang
      </button>
    </div>

    <!-- Error Alert -->
    <div v-if="error" class="rounded-lg bg-red-50 p-4 border border-red-100">
      <div class="flex">
        <div class="flex-shrink-0">
          <AlertTriangle class="w-5 h-5 text-red-400" />
        </div>
        <div class="ml-3">
          <h3 class="text-sm font-medium text-red-800">Terjadi kesalahan</h3>
          <div class="mt-2 text-sm text-red-700">
            <p>{{ error }}</p>
          </div>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- File List -->
      <div class="lg:col-span-1 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden self-start">
        <div class="px-4 py-3 border-b border-gray-100 bg-gray-50/50">
          <h2 class="text-sm font-semibold text-gray-700 flex items-center gap-2">
            <FolderOpen class="w-4 h-4 text-rose-500" />
            File Log
          </h2>
        </div>

        <div v-if="loadingFiles" class="p-8 flex flex-col items-center justify-center text-gray-500">
          <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-rose-600 mb-3"></div>
          <p class="text-sm">Memuat file...</p>
        </div>

        <div v-else-if="files.length === 0" class="p-8 text-center text-sm text-gray-500">
          Belum ada file log.
        </div>

        <ul v-else class="divide-y divide-gray-100 max-h-[70vh] overflow-y-auto">
          <li v-for="file in files" :key="file.name">
            <button
              @click="openFile(file)"
              :class="[
                'w-full flex items-center justify-between gap-2 px-4 py-3 text-left transition-colors',
                activeFile && activeFile.name === file.name
                  ? 'bg-rose-50 border-l-4 border-rose-500'
                  : 'border-l-4 border-transparent hover:bg-gray-50'
              ]"
            >
              <div class="flex items-center gap-2 min-w-0">
                <FileText
                  :class="[
                    'w-4 h-4 flex-shrink-0',
                    activeFile && activeFile.name === file.name ? 'text-rose-500' : 'text-gray-400'
                  ]"
                />
                <span
                  :class="[
                    'text-sm truncate',
                    activeFile && activeFile.name === file.name ? 'font-semibold text-rose-700' : 'text-gray-700'
                  ]"
                >
                  {{ file.name }}
                </span>
              </div>
              <span class="text-xs text-gray-400 flex-shrink-0">{{ formatSize(file.size) }}</span>
            </button>
          </li>
        </ul>
      </div>

      <!-- Log Content -->
      <div class="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div class="px-4 py-3 border-b border-gray-100 bg-gray-50/50">
          <h2 class="text-sm font-semibold text-gray-700 truncate">
            {{ activeFile ? activeFile.name : 'Isi File Log' }}
          </h2>
        </div>

        <!-- Empty State -->
        <div v-if="!activeFile && !loadingContent" class="p-12 flex flex-col items-center justify-center text-center">
          <div class="h-24 w-24 bg-rose-50 rounded-full flex items-center justify-center mb-4">
            <FileText class="h-10 w-10 text-rose-300" />
          </div>
          <h3 class="text-lg font-medium text-gray-900">Belum ada file dipilih</h3>
          <p class="mt-1 text-gray-500 max-w-sm mx-auto">Pilih file log dari kolom kiri untuk melihat isinya.</p>
        </div>

        <!-- Loading -->
        <div v-else-if="loadingContent" class="p-12 flex flex-col items-center justify-center text-gray-500">
          <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-rose-600 mb-3"></div>
          <p class="text-sm">Memuat isi file...</p>
        </div>

        <!-- Empty file -->
        <div v-else-if="entries.length === 0" class="p-12 text-center text-sm text-gray-500">
          File ini kosong.
        </div>

        <!-- Entries -->
        <div v-else class="max-h-[70vh] overflow-y-auto divide-y divide-gray-100">
          <template v-for="(entry, index) in entries" :key="index">
            <div class="px-4 py-3">
              <template v-if="isStructured(entry)">
                <div class="flex flex-wrap items-center gap-2">
                  <span
                    class="px-2.5 py-0.5 inline-flex text-xs font-medium rounded-full border uppercase"
                    :class="levelBadgeClass(entry.level)"
                  >
                    {{ entry.level }}
                  </span>
                  <span v-if="entry.timestamp" class="text-xs text-gray-500 font-mono">{{ entry.timestamp }}</span>
                </div>
                <p class="mt-1.5 text-sm text-gray-800 whitespace-pre-wrap break-words">{{ renderBody(entry) }}</p>
              </template>
              <template v-else>
                <pre class="text-xs text-gray-600 bg-gray-50 border border-gray-100 rounded-lg p-3 overflow-x-auto font-mono whitespace-pre-wrap break-words">{{ typeof entry === 'string' ? entry : JSON.stringify(entry, null, 2) }}</pre>
              </template>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>
