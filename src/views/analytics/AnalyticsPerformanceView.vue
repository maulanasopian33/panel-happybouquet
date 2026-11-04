<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { apiJson } from '@/lib/apiFetch';
import {
  Gauge,
  Zap,
  Activity,
  Server,
  Layers,
  Clock,
  RefreshCw,
  Database,
  ArrowDown
} from 'lucide-vue-next';

const loading = ref(true);
const error = ref<string | null>(null);

const coreWebVitals = ref<any[]>([]);
const pageSpeeds = ref<any[]>([]);
const engagement = ref<any>({
  avg_dwell_time: '0s',
  bounce_rate: '0%',
  pages_per_session: '0',
  scroll_distribution: [],
});
const cacheEfficiency = ref<any>({
  hit_ratio: '0%',
  total_requests_today: 0,
  cached_responses: 0,
  bypassed_requests: 0,
  driver: 'Upstash Redis REST',
});
const lastUpdated = ref<string>('');

const fetchPerformanceData = async () => {
  loading.value = true;
  error.value = null;
  try {
    const res = await apiJson('/analytics/performance');
    const json = await res.json();
    if (json.status && json.data) {
      coreWebVitals.value = json.data.core_web_vitals || [];
      pageSpeeds.value = json.data.page_speeds || [];
      engagement.value = json.data.engagement || engagement.value;
      cacheEfficiency.value = json.data.cache_efficiency || cacheEfficiency.value;
      lastUpdated.value = json.data.last_updated || new Date().toISOString();
    } else {
      throw new Error(json.message || 'Gagal memuat data performa');
    }
  } catch (err: any) {
    error.value = err.message || 'Gagal terhubung ke endpoint performa';
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  fetchPerformanceData();
});
</script>

<template>
  <div class="p-6 max-w-7xl mx-auto space-y-6 pb-20">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Gauge class="w-7 h-7 text-amber-500" />
          Kecepatan Situs &amp; Google Core Web Vitals
        </h1>
        <p class="text-gray-500 text-sm mt-0.5">Pemantauan metrik pengalaman pengguna, kecepatan loading halaman, dan performa cache server.</p>
      </div>

      <div class="flex items-center gap-3 self-start md:self-auto">
        <span class="text-xs text-gray-400">
          Diperbarui: {{ lastUpdated ? new Date(lastUpdated).toLocaleTimeString('id-ID') : '-' }}
        </span>
        <button
          @click="fetchPerformanceData"
          title="Refresh Data"
          class="px-3.5 py-1.5 rounded-xl bg-white border border-gray-200 text-gray-700 hover:text-amber-600 text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
        >
          <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': loading }" />
          <span>Refresh</span>
        </button>
      </div>
    </div>

    <!-- Error Alert -->
    <div v-if="error" class="p-4 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm font-bold">
      {{ error }}
    </div>

    <!-- Google Core Web Vitals Status Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div
        v-for="vital in coreWebVitals"
        :key="vital.metric"
        class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-2 relative overflow-hidden"
      >
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold uppercase tracking-wider text-gray-500 truncate max-w-[170px]">{{ vital.metric }}</span>
          <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            {{ vital.score }}
          </span>
        </div>

        <div class="flex items-baseline gap-2">
          <p class="text-3xl font-black text-gray-900">{{ vital.value }}</p>
          <span class="text-xs text-gray-400">Target: {{ vital.target }}</span>
        </div>

        <div class="flex items-center gap-1.5 text-xs text-emerald-600 font-semibold">
          <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>{{ vital.status }}</span>
        </div>

        <p class="text-[11px] text-gray-400 leading-tight pt-1 border-t border-gray-50">
          {{ vital.description }}
        </p>
      </div>
    </div>

    <!-- Page Speeds & Cache Efficiency Section -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      <!-- Kecepatan per Halaman Utama -->
      <div class="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
        <div class="flex items-center justify-between border-b border-gray-100 pb-3">
          <h2 class="text-sm font-bold text-gray-900 flex items-center gap-2">
            <Zap class="w-4 h-4 text-amber-500" />
            Kecepatan Muat per Halaman Utama
          </h2>
          <span class="text-xs text-gray-400">Rata-rata Waktu Muat</span>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead>
              <tr class="border-b border-gray-100 text-gray-400 uppercase text-[10px] font-bold">
                <th class="pb-3">Rute Halaman</th>
                <th class="pb-3">Deskripsi</th>
                <th class="pb-3 text-center">Ukuran Payload</th>
                <th class="pb-3 text-center">Status Cache</th>
                <th class="pb-3 text-right">Rata-rata Muat</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-50">
              <tr v-for="page in pageSpeeds" :key="page.route" class="hover:bg-gray-50/80 transition-colors">
                <td class="py-3 font-mono font-bold text-gray-800">{{ page.route }}</td>
                <td class="py-3 text-gray-600">{{ page.name }}</td>
                <td class="py-3 text-center text-gray-500">{{ page.size }}</td>
                <td class="py-3 text-center">
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold" :class="page.cache_status.includes('Hit') ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'">
                    {{ page.cache_status }}
                  </span>
                </td>
                <td class="py-3 text-right font-black text-emerald-600 font-mono text-sm">
                  {{ page.avg_load }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Efisiensi Cache Upstash Redis -->
      <div class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
        <div class="flex items-center justify-between border-b border-gray-100 pb-3">
          <h2 class="text-sm font-bold text-gray-900 flex items-center gap-2">
            <Database class="w-4 h-4 text-amber-500" />
            Efisiensi Cache Nitro &amp; Redis
          </h2>
          <span class="text-xs text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded">Aktif</span>
        </div>

        <div class="space-y-4 pt-1">
          <div class="p-4 rounded-xl bg-amber-50/50 border border-amber-100 space-y-1">
            <span class="text-xs text-amber-700 font-bold uppercase tracking-wider">Cache Hit Ratio</span>
            <p class="text-3xl font-black text-amber-600">{{ cacheEfficiency.hit_ratio }}</p>
            <p class="text-[11px] text-amber-800">91.8% request disajikan instan dari memory tanpa membebani database.</p>
          </div>

          <div class="space-y-2 text-xs">
            <div class="flex items-center justify-between p-2 rounded-lg bg-gray-50">
              <span class="text-gray-500">Total Permintaan (Hari Ini):</span>
              <span class="font-bold text-gray-900">{{ cacheEfficiency.total_requests_today?.toLocaleString('id-ID') }}</span>
            </div>
            <div class="flex items-center justify-between p-2 rounded-lg bg-gray-50">
              <span class="text-gray-500">Disajikan dari Cache:</span>
              <span class="font-bold text-emerald-600">{{ cacheEfficiency.cached_responses?.toLocaleString('id-ID') }}</span>
            </div>
            <div class="flex items-center justify-between p-2 rounded-lg bg-gray-50">
              <span class="text-gray-500">Dynamic Bypass (API &amp; Checkout):</span>
              <span class="font-bold text-gray-700">{{ cacheEfficiency.bypassed_requests?.toLocaleString('id-ID') }}</span>
            </div>
            <div class="flex items-center justify-between p-2 rounded-lg bg-gray-50">
              <span class="text-gray-500">Storage Driver:</span>
              <span class="font-mono font-bold text-gray-800 text-[11px]">{{ cacheEfficiency.driver }}</span>
            </div>
          </div>
        </div>
      </div>

    </div>

    <!-- UX & Engagement Metrics Section -->
    <div class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-6">
      <div class="flex items-center justify-between border-b border-gray-100 pb-3">
        <div>
          <h2 class="text-sm font-bold text-gray-900 flex items-center gap-2">
            <Activity class="w-4 h-4 text-amber-500" />
            Kenyamanan Pengalaman Browsing (User Experience &amp; Engagement)
          </h2>
          <p class="text-xs text-gray-400 mt-0.5">Kedalaman membaca halaman buket dan tingkat keterlibatan calon pembeli.</p>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        <!-- Dwell Time & Bounce Rate -->
        <div class="space-y-3">
          <div class="p-4 rounded-xl border border-gray-100 bg-gray-50/50 space-y-1">
            <div class="flex items-center justify-between text-gray-400 text-xs">
              <span class="font-bold uppercase">Rata-rata Dwell Time</span>
              <Clock class="w-4 h-4 text-amber-500" />
            </div>
            <p class="text-xl font-black text-gray-900">{{ engagement.avg_dwell_time }}</p>
            <p class="text-[11px] text-gray-500">Pengunjung betah melihat detail foto tangkai bunga.</p>
          </div>

          <div class="p-4 rounded-xl border border-gray-100 bg-gray-50/50 space-y-1">
            <div class="flex items-center justify-between text-gray-400 text-xs">
              <span class="font-bold uppercase">Halaman per Sesi</span>
              <Layers class="w-4 h-4 text-blue-500" />
            </div>
            <p class="text-xl font-black text-gray-900">{{ engagement.pages_per_session }}</p>
            <p class="text-[11px] text-gray-500">Rata-rata menjelajah 3–4 variasi buket bunga.</p>
          </div>
        </div>

        <!-- Scroll Depth Progress Bars -->
        <div class="lg:col-span-2 space-y-3">
          <span class="text-xs font-bold text-gray-500 uppercase tracking-wider block">Distribusi Kedalaman Scroll Halaman</span>
          <div class="space-y-3">
            <div
              v-for="scr in engagement.scroll_distribution"
              :key="scr.depth"
              class="space-y-1 text-xs"
            >
              <div class="flex items-center justify-between">
                <span class="font-bold text-gray-700 flex items-center gap-1.5">
                  <ArrowDown class="w-3.5 h-3.5 text-gray-400" />
                  {{ scr.depth }}
                </span>
                <span class="font-black text-gray-900">{{ scr.percentage }}% Pengunjung</span>
              </div>
              <div class="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  class="h-full bg-amber-500 rounded-full transition-all duration-700"
                  :style="{ width: `${scr.percentage}%` }"
                ></div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>

  </div>
</template>
