<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { aiService, type AiStatus, type AiResult } from '@/services/aiService'
import {
  Sparkles,
  Bot,
  Send,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Braces,
  Timer,
  Coins,
  RefreshCw
} from 'lucide-vue-next'

const status = ref<AiStatus | null>(null)
const loadingStatus = ref(false)
const running = ref(false)
const error = ref('')
const success = ref('')
const result = ref<AiResult | null>(null)

const prompt = ref('')
const systemInstruction = ref('')
const model = ref('')
const temperature = ref(0.7)
const maxOutputTokens = ref(1024)
const jsonMode = ref(false)

const presets = [
  {
    label: 'Deskripsi Produk',
    system: 'Kamu copywriter toko bunga. Tulis deskripsi produk yang menarik, singkat, dan jujur.',
    prompt: 'Buat deskripsi produk buket bunga mawar elegan ukuran medium, nuansa romantis, cocok untuk anniversary.'
  },
  {
    label: 'Caption Instagram',
    system: 'Kamu social media specialist. Buat caption Instagram yang engaging dengan emoji secukupnya dan hashtag relevan.',
    prompt: 'Buat caption untuk promo buket graduation, diskon 15% khusus minggu ini.'
  },
  {
    label: 'Ringkas Ulasan',
    system: 'Kamu analis pelanggan. Ringkas ulasan menjadi poin singkat dan saran perbaikan.',
    prompt: 'Ulasan: "Bunganya cantik dan wangi, pengiriman tepat waktu. Tapi kartu ucapan tulisannya kurang jelas."'
  }
]

const applyPreset = (preset: typeof presets[number]) => {
  systemInstruction.value = preset.system
  prompt.value = preset.prompt
  error.value = ''
}

const fetchStatus = async () => {
  loadingStatus.value = true
  try {
    status.value = await aiService.status()
    if (!model.value || !(status.value.models || []).includes(model.value)) {
      model.value = status.value.model
    }
  } catch (err) {
    error.value = (err as Error).message || 'Gagal memuat status AI'
  } finally {
    loadingStatus.value = false
  }
}

const run = async () => {
  if (!prompt.value.trim()) {
    error.value = 'Prompt wajib diisi'
    return
  }
  running.value = true
  error.value = ''
  success.value = ''
  result.value = null

  try {
    result.value = await aiService.generate({
      prompt: prompt.value,
      model: model.value || undefined,
      systemInstruction: systemInstruction.value || undefined,
      temperature: temperature.value,
      maxOutputTokens: maxOutputTokens.value,
      json: jsonMode.value
    })
    success.value = 'Respons AI berhasil dibuat'
  } catch (err) {
    error.value = (err as Error).message || 'Gagal memanggil AI'
  } finally {
    running.value = false
  }
}

const copyResult = async () => {
  if (!result.value) return
  const text = result.value.json
    ? JSON.stringify(result.value.json, null, 2)
    : result.value.text
  await navigator.clipboard.writeText(text)
  success.value = 'Hasil disalin ke clipboard'
  setTimeout(() => (success.value = ''), 2000)
}

const displayResult = computed(() => {
  if (!result.value) return ''
  return result.value.json
    ? JSON.stringify(result.value.json, null, 2)
    : result.value.text
})

onMounted(fetchStatus)
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Sparkles class="w-6 h-6 text-rose-500" />
          Integrasi AI Gemini
        </h1>
        <p class="mt-1 text-sm text-gray-500">
          Satu integrasi untuk semua fitur: deskripsi produk, caption, ringkasan ulasan, dan lainnya.
        </p>
      </div>
      <button
        @click="fetchStatus"
        :disabled="loadingStatus"
        class="inline-flex items-center justify-center px-4 py-2.5 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
      >
        <RefreshCw :class="['w-5 h-5 mr-2', loadingStatus && 'animate-spin']" />
        Cek Status
      </button>
    </div>

    <!-- Status Card -->
    <div
      class="rounded-xl border p-5 flex flex-wrap items-center gap-4"
      :class="status?.configured ? 'bg-green-50 border-green-200' : 'bg-amber-50 border-amber-200'"
    >
      <div
        class="h-12 w-12 rounded-xl flex items-center justify-center"
        :class="status?.configured ? 'bg-green-100' : 'bg-amber-100'"
      >
        <Bot class="w-6 h-6" :class="status?.configured ? 'text-green-600' : 'text-amber-600'" />
      </div>
      <div class="flex-1 min-w-[200px]">
        <p class="text-sm font-semibold text-gray-900">
          {{ status?.configured ? 'AI siap digunakan' : 'AI belum dikonfigurasi' }}
        </p>
        <p class="text-xs text-gray-600">
          Model: <span class="font-mono">{{ status?.model || '—' }}</span>
          <span v-if="!status?.configured">
            · Isi <code class="font-mono">GEMINI_API_KEY</code> di environment backend.
          </span>
        </p>
      </div>
      <span
        class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium"
        :class="status?.configured ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'"
      >
        <CheckCircle2 v-if="status?.configured" class="w-3.5 h-3.5" />
        <AlertTriangle v-else class="w-3.5 h-3.5" />
        {{ status?.configured ? 'Configured' : 'Not configured' }}
      </span>
    </div>

    <!-- Alerts -->
    <div v-if="error" class="rounded-lg bg-red-50 p-4 border border-red-100 flex gap-3">
      <AlertTriangle class="w-5 h-5 text-red-400 shrink-0" />
      <p class="text-sm text-red-700 flex-1">{{ error }}</p>
      <button @click="error = ''" class="text-red-500 hover:text-red-700 text-sm">Tutup</button>
    </div>
    <div v-if="success" class="rounded-lg bg-green-50 p-4 border border-green-100 flex gap-3">
      <CheckCircle2 class="w-5 h-5 text-green-500 shrink-0" />
      <p class="text-sm text-green-700 flex-1">{{ success }}</p>
      <button @click="success = ''" class="text-green-600 hover:text-green-800 text-sm">Tutup</button>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Playground -->
      <div class="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div class="px-4 py-3 border-b border-gray-100 bg-gray-50/50">
          <h2 class="text-sm font-semibold text-gray-700">Playground</h2>
        </div>
        <div class="p-4 space-y-4">
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Contoh cepat</label>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="preset in presets"
                :key="preset.label"
                @click="applyPreset(preset)"
                class="px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 text-gray-600 hover:border-rose-300 hover:text-rose-600 hover:bg-rose-50 transition"
              >
                {{ preset.label }}
              </button>
            </div>
          </div>

          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Model</label>
            <select
              v-model="model"
              class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-rose-500"
            >
              <option v-if="model && !(status?.models || []).includes(model)" :value="model">{{ model }}</option>
              <option v-for="item in status?.models || []" :key="item" :value="item">{{ item }}</option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">System instruction (opsional)</label>
            <textarea
              v-model="systemInstruction"
              rows="2"
              placeholder="Peran atau gaya jawaban AI"
              class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-transparent"
            ></textarea>
          </div>

          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Prompt *</label>
            <textarea
              v-model="prompt"
              rows="5"
              placeholder="Tulis instruksi untuk AI..."
              class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-transparent"
            ></textarea>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">
                Temperature: <span class="font-mono">{{ temperature }}</span>
              </label>
              <input
                v-model.number="temperature"
                type="range"
                min="0"
                max="2"
                step="0.1"
                class="w-full accent-rose-600"
              />
            </div>
            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">Max tokens</label>
              <input
                v-model.number="maxOutputTokens"
                type="number"
                min="1"
                max="8192"
                class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-transparent"
              />
            </div>
          </div>

          <label class="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
            <input v-model="jsonMode" type="checkbox" class="rounded border-gray-300 text-rose-600 focus:ring-rose-500" />
            <Braces class="w-4 h-4 text-gray-400" />
            Mode JSON (hasil dipaksa berupa JSON valid)
          </label>

          <button
            @click="run"
            :disabled="running || !status?.configured"
            class="w-full inline-flex items-center justify-center px-4 py-2.5 rounded-lg text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            <Loader2 v-if="running" class="animate-spin w-4 h-4 mr-2" />
            <Send v-else class="w-4 h-4 mr-2" />
            {{ running ? 'Memproses...' : 'Jalankan AI' }}
          </button>
        </div>
      </div>

      <!-- Result -->
      <div class="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div class="px-4 py-3 border-b border-gray-100 bg-gray-50/50 flex items-center justify-between">
          <h2 class="text-sm font-semibold text-gray-700">Hasil</h2>
          <button
            v-if="result"
            @click="copyResult"
            class="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-rose-600"
          >
            <Copy class="w-3.5 h-3.5" /> Salin
          </button>
        </div>

        <div v-if="!result && !running" class="p-12 text-center">
          <div class="h-20 w-20 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <Sparkles class="h-9 w-9 text-rose-300" />
          </div>
          <p class="text-sm text-gray-500">Hasil AI akan muncul di sini.</p>
        </div>

        <div v-else-if="running" class="p-12 flex flex-col items-center text-gray-500">
          <Loader2 class="animate-spin h-8 w-8 text-rose-600 mb-3" />
          <p class="text-sm">Menunggu respons Gemini...</p>
        </div>

        <div v-else-if="result" class="divide-y divide-gray-100">
          <div class="p-4 max-h-[50vh] overflow-auto">
            <pre class="text-sm text-gray-800 whitespace-pre-wrap break-words font-sans">{{ displayResult }}</pre>
          </div>
          <div class="px-4 py-3 bg-gray-50/50 flex flex-wrap items-center gap-4 text-xs text-gray-500">
            <span class="inline-flex items-center gap-1"><Timer class="w-3.5 h-3.5" /> {{ result.latencyMs }} ms</span>
            <span class="inline-flex items-center gap-1"><Coins class="w-3.5 h-3.5" /> {{ result.usage.totalTokens }} tokens</span>
            <span class="font-mono">{{ result.model }}</span>
            <span v-if="result.finishReason">finish: {{ result.finishReason }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Reuse note -->
    <div class="rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-600">
      <p class="font-medium text-gray-800 mb-1">Dipakai ulang oleh fitur lain</p>
      <p>Backend: <code class="font-mono text-xs bg-gray-100 px-1.5 py-0.5 rounded">require('../services/geminiService')</code> →
        <code class="font-mono text-xs bg-gray-100 px-1.5 py-0.5 rounded">generateText</code>,
        <code class="font-mono text-xs bg-gray-100 px-1.5 py-0.5 rounded">generateJson</code>,
        <code class="font-mono text-xs bg-gray-100 px-1.5 py-0.5 rounded">generateStructured</code>,
        <code class="font-mono text-xs bg-gray-100 px-1.5 py-0.5 rounded">chat</code>.</p>
    </div>
  </div>
</template>
