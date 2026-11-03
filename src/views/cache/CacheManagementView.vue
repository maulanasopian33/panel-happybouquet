<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { cacheService, type CacheKey, type CacheKeysResponse, type CacheStats, type CacheSource } from '@/services/cacheService'
import { 
  Database, 
  RefreshCw, 
  Search, 
  Trash2, 
  Plus, 
  Eye, 
  Clock, 
  AlertTriangle,
  Loader2,
  X,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  Server,
  MemoryStick,
  Users,
  Key,
  Zap
} from 'lucide-vue-next'

// State
const keys = ref<CacheKeysResponse | null>(null)
const selectedKey = ref<CacheKey | null>(null)
const stats = ref<CacheStats | null>(null)
const source = ref<CacheSource>('upstash')
const loadingKeys = ref(false)
const loadingKey = ref(false)
const loadingStats = ref(false)
const loadingAction = ref(false)
const error = ref('')
const success = ref('')
const searchPattern = ref('*')
const searchLimit = ref(100)
const showSetKeyModal = ref(false)
const showExpiryModal = ref(false)
const showFlushConfirm = ref(false)
const newKey = ref('')
const newValue = ref('{}')
const newTTL = ref('')
const expiryKey = ref('')
const expiryTTL = ref('')
const expiryTTLMs = ref('')

// Formatters
const formatBytes = (bytes: number) => {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

const formatUptime = (seconds: number) => {
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  return `${days}h ${hours}m ${minutes}s`
}

const formatTTL = (ttl: number) => {
  if (ttl === -2) return 'Key tidak ada'
  if (ttl === -1) return 'Tidak ada expiry'
  if (ttl < 60) return `${ttl}s`
  if (ttl < 3600) return `${Math.floor(ttl / 60)}m ${ttl % 60}s`
  return `${Math.floor(ttl / 3600)}h ${Math.floor((ttl % 3600) / 60)}m`
}

const parseJsonSafe = (str: string): any => {
  try {
    return JSON.parse(str)
  } catch {
    return str
  }
}

const formatValue = (value: any): string => {
  if (typeof value === 'string') return value
  return JSON.stringify(value, null, 2)
}

// Actions
const fetchKeys = async () => {
  loadingKeys.value = true
  error.value = ''
  try {
    keys.value = await cacheService.listKeys(searchPattern.value, searchLimit.value, source.value)
  } catch (err) {
    error.value = (err as Error).message || 'Gagal memuat keys'
  } finally {
    loadingKeys.value = false
  }
}

const fetchStats = async () => {
  loadingStats.value = true
  try {
    stats.value = await cacheService.getStats(source.value)
  } catch (err) {
    console.error('Failed to load stats:', err)
  } finally {
    loadingStats.value = false
  }
}

const viewKey = async (key: string) => {
  loadingKey.value = true
  error.value = ''
  try {
    selectedKey.value = await cacheService.getKey(key, source.value)
  } catch (err) {
    error.value = (err as Error).message || 'Gagal memuat key'
    selectedKey.value = null
  } finally {
    loadingKey.value = false
  }
}

const deleteKey = async (key: string) => {
  if (!confirm(`Hapus key "${key}"?`)) return
  loadingAction.value = true
  try {
    await cacheService.deleteKey(key, source.value)
    success.value = `Key "${key}" berhasil dihapus`
    fetchKeys()
    if (selectedKey.value?.key === key) {
      selectedKey.value = null
    }
  } catch (err) {
    error.value = (err as Error).message || 'Gagal menghapus key'
  } finally {
    loadingAction.value = false
  }
}

const handleSetKey = async () => {
  if (!newKey.value.trim()) {
    error.value = 'Key wajib diisi'
    return
  }
  loadingAction.value = true
  try {
    const value = parseJsonSafe(newValue.value)
    const ttl = newTTL.value ? parseInt(newTTL.value, 10) : undefined
    await cacheService.setKey({ key: newKey.value, value, ttl, source: source.value })
    success.value = `Key "${newKey.value}" berhasil disimpan`
    showSetKeyModal.value = false
    newKey.value = ''
    newValue.value = '{}'
    newTTL.value = ''
    fetchKeys()
  } catch (err) {
    error.value = (err as Error).message || 'Gagal menyimpan key'
  } finally {
    loadingAction.value = false
  }
}

const handleSetExpiry = async () => {
  if (!expiryKey.value) return
  loadingAction.value = true
  try {
    const payload: any = {}
    if (expiryTTL.value) payload.ttl = parseInt(expiryTTL.value, 10)
    if (expiryTTLMs.value) payload.ttlMs = parseInt(expiryTTLMs.value, 10)
    await cacheService.setKeyExpiry(expiryKey.value, payload, source.value)
    success.value = `Expiry untuk "${expiryKey.value}" berhasil diatur`
    showExpiryModal.value = false
    expiryKey.value = ''
    expiryTTL.value = ''
    expiryTTLMs.value = ''
    if (selectedKey.value?.key === expiryKey.value) {
      viewKey(expiryKey.value)
    }
    fetchKeys()
  } catch (err) {
    error.value = (err as Error).message || 'Gagal mengatur expiry'
  } finally {
    loadingAction.value = false
  }
}

const handleFlushAll = async () => {
  if (!confirm('PERINGATAN: Ini akan menghapus SEMUA cache Redis. Lanjutkan?')) return
  loadingAction.value = true
  try {
    await cacheService.flushAll(source.value)
    success.value = 'Semua cache berhasil dihapus (FLUSHALL)'
    showFlushConfirm.value = false
    fetchKeys()
    selectedKey.value = null
    fetchStats()
  } catch (err) {
    error.value = (err as Error).message || 'Gagal flush cache'
  } finally {
    loadingAction.value = false
  }
}

const openSetKeyModal = () => {
  showSetKeyModal.value = true
  newKey.value = ''
  newValue.value = '{}'
  newTTL.value = ''
  error.value = ''
}

const openExpiryModal = (key: string) => {
  showExpiryModal.value = true
  expiryKey.value = key
  expiryTTL.value = ''
  expiryTTLMs.value = ''
  error.value = ''
}

const openFlushConfirm = () => {
  showFlushConfirm.value = true
}

const copyToClipboard = async (text: string) => {
  await navigator.clipboard.writeText(text)
  success.value = 'Disalin ke clipboard!'
  setTimeout(() => success.value = '', 2000)
}

const clearMessages = () => {
  error.value = ''
  success.value = ''
}

const totalKeys = computed(() => keys.value?.count || 0)

onMounted(() => {
  fetchKeys()
  fetchStats()
})

watch(source, () => {
  selectedKey.value = null
  fetchKeys()
  fetchStats()
})
</script>

<template>
  <div class="space-y-6">
    <!-- Page Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Database class="w-6 h-6 text-rose-500" />
          Cache Management (Redis/Upstash)
        </h1>
        <p class="mt-1 text-sm text-gray-500">Kelola cache Redis: lihat, tambah, hapus, atur TTL, dan flush cache.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <select
          v-model="source"
          class="px-3 py-2.5 text-sm border border-gray-300 rounded-lg bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-rose-500"
          title="Pilih instance Redis"
        >
          <option value="upstash">Upstash (cache Nuxt)</option>
          <option value="local">Local Redis (analytics)</option>
        </select>
        <button
          @click="fetchKeys; fetchStats"
          class="inline-flex items-center justify-center px-4 py-2.5 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-rose-500 transition-all"
          :disabled="loadingKeys || loadingStats"
        >
          <RefreshCw :class="['w-5 h-5 mr-2', (loadingKeys || loadingStats) && 'animate-spin']" />
          Refresh
        </button>
        <button
          @click="openSetKeyModal"
          class="inline-flex items-center justify-center px-4 py-2.5 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-rose-500 transition-all hover:shadow-lg hover:shadow-rose-500/20"
        >
          <Plus class="w-5 h-5 mr-2" />
          Tambah Key
        </button>
        <button
          @click="openFlushConfirm"
          class="inline-flex items-center justify-center px-4 py-2.5 border border-red-300 rounded-lg shadow-sm text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-all"
        >
          <Trash2 class="w-5 h-5 mr-2" />
          Flush All
        </button>
      </div>
    </div>

    <!-- Error/Success Alerts -->
    <div v-if="error" class="rounded-lg bg-red-50 p-4 border border-red-100">
      <div class="flex">
        <div class="flex-shrink-0"><AlertTriangle class="w-5 h-5 text-red-400" /></div>
        <div class="ml-3 flex-1">
          <h3 class="text-sm font-medium text-red-800">Error</h3>
          <p class="mt-1 text-sm text-red-700">{{ error }}</p>
        </div>
        <button @click="error = ''" class="text-red-500 hover:text-red-700"><X class="w-5 h-5" /></button>
      </div>
    </div>
    <div v-if="success" class="rounded-lg bg-green-50 p-4 border border-green-100">
      <div class="flex">
        <div class="flex-shrink-0"><Check class="w-5 h-5 text-green-400" /></div>
        <div class="ml-3"><p class="text-sm text-green-800">{{ success }}</p></div>
        <button @click="success = ''" class="text-green-500 hover:text-green-700"><X class="w-5 h-5" /></button>
      </div>
    </div>

    <!-- Stats Cards -->
    <div v-if="stats" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
        <div class="flex items-center">
          <div class="h-12 w-12 bg-rose-100 rounded-xl flex items-center justify-center">
            <MemoryStick class="w-6 h-6 text-rose-600" />
          </div>
          <div class="ml-4">
            <p class="text-sm font-medium text-gray-500">Memory Used</p>
            <p class="text-2xl font-bold text-gray-900">{{ stats.memory.used }}</p>
          </div>
        </div>
      </div>
      <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
        <div class="flex items-center">
          <div class="h-12 w-12 bg-amber-100 rounded-xl flex items-center justify-center">
            <Zap class="w-6 h-6 text-amber-600" />
          </div>
          <div class="ml-4">
            <p class="text-sm font-medium text-gray-500">Memory Peak</p>
            <p class="text-2xl font-bold text-gray-900">{{ stats.memory.peak }}</p>
          </div>
        </div>
      </div>
      <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
        <div class="flex items-center">
          <div class="h-12 w-12 bg-blue-100 rounded-xl flex items-center justify-center">
            <Users class="w-6 h-6 text-blue-600" />
          </div>
          <div class="ml-4">
            <p class="text-sm font-medium text-gray-500">Connected Clients</p>
            <p class="text-2xl font-bold text-gray-900">{{ stats.clients.connected }}</p>
          </div>
        </div>
      </div>
      <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
        <div class="flex items-center">
          <div class="h-12 w-12 bg-purple-100 rounded-xl flex items-center justify-center">
            <Key class="w-6 h-6 text-purple-600" />
          </div>
          <div class="ml-4">
            <p class="text-sm font-medium text-gray-500">Total Keys</p>
            <p class="text-2xl font-bold text-gray-900">{{ totalKeys }}</p>
          </div>
        </div>
      </div>
      <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
        <div class="flex items-center">
          <div class="h-12 w-12 bg-green-100 rounded-xl flex items-center justify-center">
            <Server class="w-6 h-6 text-green-600" />
          </div>
          <div class="ml-4">
            <p class="text-sm font-medium text-gray-500">Uptime</p>
            <p class="text-2xl font-bold text-gray-900">{{ formatUptime(stats.uptime) }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Search & Keys List + Key Detail -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Left: Search + Keys List -->
      <div class="lg:col-span-1 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden self-start">
        <div class="px-4 py-3 border-b border-gray-100 bg-gray-50/50">
          <h2 class="text-sm font-semibold text-gray-700 flex items-center gap-2">
            <Key class="w-4 h-4 text-rose-500" />
            Cache Keys
          </h2>
        </div>

        <!-- Search -->
        <div class="p-4 border-b border-gray-100 space-y-3">
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Pattern (SCAN)</label>
            <div class="flex gap-2">
              <input
                v-model="searchPattern"
                @keyup.enter="fetchKeys"
                type="text"
                placeholder="*"
                class="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-transparent"
              />
              <button @click="fetchKeys" :disabled="loadingKeys" class="px-3 py-2 text-sm bg-rose-600 text-white rounded-lg hover:bg-rose-700 disabled:opacity-50">
                <Search class="w-4 h-4" />
              </button>
            </div>
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Limit</label>
            <input
              v-model.number="searchLimit"
              type="number"
              min="1"
              max="1000"
              class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-transparent"
            />
          </div>
        </div>

        <!-- Keys List -->
        <div v-if="loadingKeys" class="p-8 flex flex-col items-center justify-center text-gray-500">
          <Loader2 class="animate-spin h-8 w-8 text-rose-600 mb-3" />
          <p class="text-sm">Memuat keys...</p>
        </div>

        <div v-else-if="!keys || keys.count === 0" class="p-8 text-center text-sm text-gray-500">
          Tidak ada key ditemukan untuk pattern "{{ searchPattern }}"
        </div>

        <ul v-else class="divide-y divide-gray-100 max-h-[70vh] overflow-y-auto">
          <li v-for="key in keys.keys" :key="key">
            <button
              @click="viewKey(key)"
              class="w-full flex items-center justify-between gap-2 px-4 py-3 text-left transition-colors"
              :class="selectedKey && selectedKey.key === key ? 'bg-rose-50 border-l-4 border-rose-500' : 'border-l-4 border-transparent hover:bg-gray-50'"
            >
              <div class="flex items-center gap-2 min-w-0">
                <Key :class="['w-4 h-4 flex-shrink-0', selectedKey && selectedKey.key === key ? 'text-rose-500' : 'text-gray-400']" />
                <span class="text-sm truncate" :class="selectedKey && selectedKey.key === key ? 'font-semibold text-rose-700' : 'text-gray-700'">{{ key }}</span>
              </div>
              <Clock class="w-4 h-4 text-gray-400 flex-shrink-0" title="Klik untuk lihat TTL" />
            </button>
          </li>
        </ul>

        <!-- Keys Info -->
        <div v-if="keys" class="px-4 py-3 border-t border-gray-100 bg-gray-50/50 text-xs text-gray-500">
          <span>{{ keys.count }} keys</span>
          <span class="mx-2">•</span>
          <span>Cursor: {{ keys.cursor }}</span>
        </div>
      </div>

      <!-- Right: Key Detail / Empty / Actions -->
      <div class="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div class="px-4 py-3 border-b border-gray-100 bg-gray-50/50 flex items-center justify-between">
          <h2 class="text-sm font-semibold text-gray-700 truncate flex items-center gap-2">
            <Eye class="w-4 h-4 text-rose-500" />
            {{ selectedKey ? `Key: ${selectedKey.key}` : 'Detail Key' }}
          </h2>
          <div class="flex items-center gap-2">
            <button v-if="selectedKey" @click="copyToClipboard(selectedKey.key)" class="p-2 text-gray-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition" title="Copy key">
              <Copy class="w-4 h-4" />
            </button>
            <button v-if="selectedKey" @click="openExpiryModal(selectedKey.key)" class="p-2 text-gray-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition" title="Atur Expiry">
              <Clock class="w-4 h-4" />
            </button>
            <button v-if="selectedKey" @click="deleteKey(selectedKey.key)" class="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition" title="Hapus Key">
              <Trash2 class="w-4 h-4" />
            </button>
          </div>
        </div>

        <!-- Empty State -->
        <div v-if="!selectedKey && !loadingKey" class="p-12 flex flex-col items-center justify-center text-center">
          <div class="h-24 w-24 bg-rose-50 rounded-full flex items-center justify-center mb-4">
            <Key class="h-10 w-10 text-rose-300" />
          </div>
          <h3 class="text-lg font-medium text-gray-900">Belum ada key dipilih</h3>
          <p class="mt-1 text-gray-500 max-w-sm mx-auto">Cari dan pilih key dari kolom kiri, atau tambah key baru.</p>
        </div>

        <!-- Loading -->
        <div v-else-if="loadingKey" class="p-12 flex flex-col items-center justify-center text-gray-500">
          <Loader2 class="animate-spin h-8 w-8 border-b-2 border-rose-600 mb-3" />
          <p class="text-sm">Memuat detail key...</p>
        </div>

        <!-- Key Detail -->
        <div v-else-if="selectedKey" class="p-6 space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div class="bg-gray-50 rounded-lg p-4">
              <p class="text-xs font-medium text-gray-500 uppercase tracking-wide">Key</p>
              <p class="text-sm font-mono text-gray-900 break-all">{{ selectedKey.key }}</p>
            </div>
            <div class="bg-gray-50 rounded-lg p-4">
              <p class="text-xs font-medium text-gray-500 uppercase tracking-wide">TTL</p>
              <p class="text-sm font-mono text-gray-900" :class="selectedKey.ttl === -1 ? 'text-green-600' : selectedKey.ttl === -2 ? 'text-red-600' : 'text-blue-600'">
                {{ formatTTL(selectedKey.ttl) }}
              </p>
            </div>
            <div class="bg-gray-50 rounded-lg p-4">
              <p class="text-xs font-medium text-gray-500 uppercase tracking-wide">Status</p>
              <p class="text-sm font-medium" :class="selectedKey.ttl === -1 ? 'text-green-600' : selectedKey.ttl === -2 ? 'text-red-600' : 'text-blue-600'">
                {{ selectedKey.ttl === -1 ? 'Persisten (no expiry)' : selectedKey.ttl === -2 ? 'Tidak ditemukan' : 'Aktif dengan expiry' }}
              </p>
            </div>
          </div>

          <div>
            <p class="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Value</p>
            <div class="bg-gray-900 rounded-lg p-4 max-h-[50vh] overflow-auto">
              <pre class="text-green-300 text-xs font-mono whitespace-pre-wrap break-words">{{ formatValue(selectedKey.value) }}</pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Set Key Modal -->
  <div v-if="showSetKeyModal" class="fixed inset-0 z-50 overflow-y-auto">
    <div class="flex min-h-full items-center justify-center p-4">
      <div class="fixed inset-0 bg-black/50 transition-opacity" @click="showSetKeyModal = false"></div>
      <div class="relative bg-white rounded-xl shadow-xl max-w-md w-full p-6">
        <h3 class="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2"><Plus class="w-5 h-5 text-rose-500" /> Tambah Cache Key</h3>
        
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Key *</label>
            <input v-model="newKey" type="text" placeholder="contoh: user:123" class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-transparent" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Value (JSON) *</label>
            <textarea v-model="newValue" rows="4" class="w-full px-3 py-2 text-sm font-mono border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-transparent" placeholder='{"name": "John", "active": true}'></textarea>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">TTL (detik, opsional)</label>
            <input v-model="newTTL" type="number" min="1" placeholder="3600" class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-transparent" />
            <p class="mt-1 text-xs text-gray-500">Kosongkan untuk key persisten (tanpa expiry)</p>
          </div>
        </div>

        <div class="mt-6 flex justify-end gap-3">
          <button @click="showSetKeyModal = false" class="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">Batal</button>
          <button @click="handleSetKey" :disabled="loadingAction" class="px-4 py-2 text-sm font-medium text-white bg-rose-600 rounded-lg hover:bg-rose-700 disabled:opacity-50">
            <Loader2 v-if="loadingAction" class="animate-spin w-4 h-4 mr-2" />
            Simpan
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- Set Expiry Modal -->
  <div v-if="showExpiryModal" class="fixed inset-0 z-50 overflow-y-auto">
    <div class="flex min-h-full items-center justify-center p-4">
      <div class="fixed inset-0 bg-black/50 transition-opacity" @click="showExpiryModal = false"></div>
      <div class="relative bg-white rounded-xl shadow-xl max-w-md w-full p-6">
        <h3 class="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2"><Clock class="w-5 h-5 text-rose-500" /> Atur Expiry Key</h3>
        
        <div class="space-y-4">
          <div class="bg-gray-50 rounded-lg p-3">
            <p class="text-xs text-gray-500">Key</p>
            <p class="font-mono text-sm text-gray-900">{{ expiryKey }}</p>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">TTL (detik)</label>
            <input v-model="expiryTTL" type="number" min="1" placeholder="3600" class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-transparent" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">TTL (milliseconds)</label>
            <input v-model="expiryTTLMs" type="number" min="1" placeholder="3600000" class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-transparent" />
            <p class="mt-1 text-xs text-gray-500">Isi salah satu saja (TTL detik atau milliseconds)</p>
          </div>
        </div>

        <div class="mt-6 flex justify-end gap-3">
          <button @click="showExpiryModal = false" class="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">Batal</button>
          <button @click="handleSetExpiry" :disabled="loadingAction" class="px-4 py-2 text-sm font-medium text-white bg-rose-600 rounded-lg hover:bg-rose-700 disabled:opacity-50">
            <Loader2 v-if="loadingAction" class="animate-spin w-4 h-4 mr-2" />
            Atur Expiry
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- Flush Confirm Modal -->
  <div v-if="showFlushConfirm" class="fixed inset-0 z-50 overflow-y-auto">
    <div class="flex min-h-full items-center justify-center p-4">
      <div class="fixed inset-0 bg-black/50 transition-opacity" @click="showFlushConfirm = false"></div>
      <div class="relative bg-white rounded-xl shadow-xl max-w-md w-full p-6 border border-red-200">
        <div class="flex items-center gap-3 mb-4">
          <div class="h-10 w-10 bg-red-100 rounded-full flex items-center justify-center"><Trash2 class="w-5 h-5 text-red-600" /></div>
          <h3 class="text-lg font-semibold text-gray-900">Konfirmasi Flush All Cache</h3>
        </div>
        <p class="text-sm text-gray-600 mb-4">Tindakan ini akan menghapus <strong>SEMUA</strong> data di Redis. Tindakan ini tidak dapat dibatalkan.</p>
        <div class="flex justify-end gap-3">
          <button @click="showFlushConfirm = false" class="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">Batal</button>
          <button @click="handleFlushAll" :disabled="loadingAction" class="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50">
            <Loader2 v-if="loadingAction" class="animate-spin w-4 h-4 mr-2" />
            Ya, Flush Semua
          </button>
        </div>
      </div>
    </div>
  </div>
</template>