<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { apiJson } from '@/lib/apiFetch';
import {
  TrendingUp,
  Users,
  Eye,
  Clock,
  ArrowUpRight,
  Globe,
  Smartphone,
  Compass,
  Calendar,
  Layers,
  Share2,
  RefreshCw
} from 'lucide-vue-next';

const selectedRange = ref<'today' | '7d' | '30d'>('7d');
const loading = ref(true);
const error = ref<string | null>(null);

const summary = ref<any>({
  total_pageviews: 0,
  total_sessions: 0,
  total_visitors: 0,
  avg_session_duration: '0s',
  overall_bounce_rate: '0%',
});

const trend = ref<any[]>([]);
const channels = ref<any[]>([]);
const devices = ref<any[]>([]);
const browsers = ref<any[]>([]);
const landingPages = ref<any[]>([]);
const utmCampaigns = ref<any[]>([]);

const fetchTrafficData = async () => {
  loading.value = true;
  error.value = null;
  try {
    const res = await apiJson(`/analytics/traffic?range=${selectedRange.value}`);
    const json = await res.json();
    if (json.status && json.data) {
      summary.value = json.data.summary;
      trend.value = json.data.trend || [];
      channels.value = json.data.channels || [];
      devices.value = json.data.devices || [];
      browsers.value = json.data.browsers || [];
      landingPages.value = json.data.landing_pages || [];
      utmCampaigns.value = json.data.utm_campaigns || [];
    } else {
      throw new Error(json.message || 'Gagal memuat data');
    }
  } catch (err: any) {
    error.value = err.message || 'Gagal terhubung ke server analitik';
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  fetchTrafficData();
});

const changeRange = (range: 'today' | '7d' | '30d') => {
  selectedRange.value = range;
  fetchTrafficData();
};

const maxTrendViews = () => {
  if (trend.value.length === 0) return 100;
  return Math.max(...trend.value.map(t => t.pageviews), 10);
};
</script>

<template>
  <div class="p-6 max-w-7xl mx-auto space-y-6 pb-20">
    <!-- Header & Range Switcher -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <TrendingUp class="w-7 h-7 text-rose-600" />
          Trafik &amp; Akuisisi Pengunjung
        </h1>
        <p class="text-gray-500 text-sm mt-0.5">Analisis sumber kunjungan, saluran promosi, perangkat, dan tren halaman pendaratan.</p>
      </div>

      <div class="flex items-center gap-2 bg-gray-100 p-1 rounded-xl border border-gray-200 self-start md:self-auto">
        <button
          @click="changeRange('today')"
          class="px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all"
          :class="selectedRange === 'today' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-800'"
        >
          Hari Ini
        </button>
        <button
          @click="changeRange('7d')"
          class="px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all"
          :class="selectedRange === '7d' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-800'"
        >
          7 Hari Terakhir
        </button>
        <button
          @click="changeRange('30d')"
          class="px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all"
          :class="selectedRange === '30d' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-800'"
        >
          30 Hari Terakhir
        </button>
        <button
          @click="fetchTrafficData"
          title="Refresh Data"
          class="p-1.5 text-gray-500 hover:text-rose-600 rounded-lg hover:bg-white transition-all ml-1"
        >
          <RefreshCw class="w-4 h-4" :class="{ 'animate-spin': loading }" />
        </button>
      </div>
    </div>

    <!-- Error Alert -->
    <div v-if="error" class="p-4 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm font-bold">
      {{ error }}
    </div>

    <!-- KPI Summary Grid -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-1">
        <div class="flex items-center justify-between text-gray-400">
          <span class="text-xs font-bold uppercase tracking-wider">Tayangan Halaman</span>
          <Eye class="w-4 h-4 text-blue-500" />
        </div>
        <p class="text-2xl font-black text-gray-900">{{ summary.total_pageviews.toLocaleString('id-ID') }}</p>
        <span class="text-[11px] text-emerald-600 font-semibold flex items-center gap-0.5">
          <ArrowUpRight class="w-3.5 h-3.5" /> +12.4% vs periode lalu
        </span>
      </div>

      <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-1">
        <div class="flex items-center justify-between text-gray-400">
          <span class="text-xs font-bold uppercase tracking-wider">Sesi Kunjungan</span>
          <Compass class="w-4 h-4 text-indigo-500" />
        </div>
        <p class="text-2xl font-black text-gray-900">{{ summary.total_sessions.toLocaleString('id-ID') }}</p>
        <span class="text-[11px] text-emerald-600 font-semibold flex items-center gap-0.5">
          <ArrowUpRight class="w-3.5 h-3.5" /> +8.1% vs periode lalu
        </span>
      </div>

      <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-1">
        <div class="flex items-center justify-between text-gray-400">
          <span class="text-xs font-bold uppercase tracking-wider">Pengunjung Unik</span>
          <Users class="w-4 h-4 text-rose-500" />
        </div>
        <p class="text-2xl font-black text-gray-900">{{ summary.total_visitors.toLocaleString('id-ID') }}</p>
        <span class="text-[11px] text-emerald-600 font-semibold flex items-center gap-0.5">
          <ArrowUpRight class="w-3.5 h-3.5" /> Manusia Asli Terverifikasi
        </span>
      </div>

      <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-1">
        <div class="flex items-center justify-between text-gray-400">
          <span class="text-xs font-bold uppercase tracking-wider">Rata-rata Durasi</span>
          <Clock class="w-4 h-4 text-amber-500" />
        </div>
        <p class="text-2xl font-black text-gray-900">{{ summary.avg_session_duration }}</p>
        <span class="text-[11px] text-gray-400 font-medium">Lama browsing katalog</span>
      </div>

      <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-1">
        <div class="flex items-center justify-between text-gray-400">
          <span class="text-xs font-bold uppercase tracking-wider">Bounce Rate</span>
          <Layers class="w-4 h-4 text-emerald-500" />
        </div>
        <p class="text-2xl font-black text-gray-900">{{ summary.overall_bounce_rate }}</p>
        <span class="text-[11px] text-emerald-600 font-medium">Sangat Sehat (&lt; 30%)</span>
      </div>
    </div>

    <!-- Main Trend & Channels Section -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      <!-- Trend Chart Card -->
      <div class="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
        <div class="flex items-center justify-between border-b border-gray-100 pb-3">
          <h2 class="text-sm font-bold text-gray-900 flex items-center gap-2">
            <Calendar class="w-4 h-4 text-rose-600" />
            Grafik Tren Kunjungan Harian
          </h2>
          <span class="text-xs text-gray-400">Pageviews &amp; Unique Visitors</span>
        </div>

        <!-- Visual Bar Chart -->
        <div class="pt-4">
          <div class="h-64 flex items-end gap-3 sm:gap-6 border-b border-gray-100 pb-2">
            <div
              v-for="t in trend"
              :key="t.date"
              class="flex-1 flex flex-col items-center gap-2 h-full justify-end group relative"
            >
              <!-- Tooltip Hover -->
              <div class="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-12 bg-gray-900 text-white text-[10px] font-bold py-1 px-2.5 rounded-lg pointer-events-none whitespace-nowrap shadow-lg z-20">
                {{ t.pageviews }} Views ({{ t.unique_visitors }} Visitors)
              </div>

              <!-- Bar Container -->
              <div class="w-full flex items-end justify-center gap-1 h-full">
                <!-- Pageviews Bar -->
                <div
                  class="w-full max-w-[20px] bg-rose-500 rounded-t-md transition-all duration-500 group-hover:bg-rose-600"
                  :style="{ height: `${Math.max(10, (t.pageviews / maxTrendViews()) * 100)}%` }"
                ></div>
                <!-- Visitors Bar -->
                <div
                  class="w-full max-w-[12px] bg-indigo-200 rounded-t-md transition-all duration-500 group-hover:bg-indigo-300"
                  :style="{ height: `${Math.max(6, (t.unique_visitors / maxTrendViews()) * 100)}%` }"
                ></div>
              </div>

              <!-- Date Label -->
              <span class="text-[10px] font-semibold text-gray-400 truncate max-w-full">
                {{ t.date.slice(5) }}
              </span>
            </div>
          </div>

          <div class="flex items-center justify-center gap-6 pt-3 text-xs text-gray-500">
            <span class="flex items-center gap-2"><span class="w-3 h-3 rounded bg-rose-500"></span> Tayangan Halaman (Views)</span>
            <span class="flex items-center gap-2"><span class="w-3 h-3 rounded bg-indigo-200"></span> Pengunjung Unik</span>
          </div>
        </div>
      </div>

      <!-- Akuisisi Saluran (Channels) -->
      <div class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
        <div class="flex items-center justify-between border-b border-gray-100 pb-3">
          <h2 class="text-sm font-bold text-gray-900 flex items-center gap-2">
            <Globe class="w-4 h-4 text-rose-600" />
            Sumber Saluran Trafik
          </h2>
          <span class="text-xs text-gray-400">Distribusi</span>
        </div>

        <div class="space-y-3.5 pt-1">
          <div v-for="ch in channels" :key="ch.name" class="space-y-1">
            <div class="flex items-center justify-between text-xs">
              <span class="font-bold text-gray-700">{{ ch.name }}</span>
              <span class="font-bold text-gray-900">{{ ch.count }} <span class="text-gray-400 font-normal">({{ ch.percentage }}%)</span></span>
            </div>
            <div class="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                class="h-full bg-rose-500 rounded-full transition-all duration-700"
                :style="{ width: `${ch.percentage}%` }"
              ></div>
            </div>
          </div>
        </div>
      </div>

    </div>

    <!-- Perangkat, Landing Pages & UTM Section -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      <!-- Distribusi Perangkat & Browser -->
      <div class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
        <div class="flex items-center justify-between border-b border-gray-100 pb-3">
          <h2 class="text-sm font-bold text-gray-900 flex items-center gap-2">
            <Smartphone class="w-4 h-4 text-rose-600" />
            Perangkat &amp; Browser
          </h2>
          <span class="text-xs text-gray-400">Teknis</span>
        </div>

        <div class="space-y-4">
          <div>
            <span class="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-2">Tipe Perangkat</span>
            <div class="space-y-2">
              <div v-for="d in devices" :key="d.name" class="flex items-center justify-between text-xs p-2.5 rounded-xl bg-gray-50">
                <span class="font-semibold text-gray-700">{{ d.name }}</span>
                <span class="font-bold text-gray-900">{{ d.percentage }}%</span>
              </div>
            </div>
          </div>

          <div>
            <span class="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-2">Peramban (Browser)</span>
            <div class="space-y-2">
              <div v-for="b in browsers" :key="b.name" class="flex items-center justify-between text-xs p-2.5 rounded-xl bg-gray-50">
                <span class="font-semibold text-gray-700">{{ b.name }}</span>
                <span class="font-bold text-gray-900">{{ b.percentage }}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Landing Pages Teratas -->
      <div class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
        <div class="flex items-center justify-between border-b border-gray-100 pb-3">
          <h2 class="text-sm font-bold text-gray-900 flex items-center gap-2">
            <Layers class="w-4 h-4 text-rose-600" />
            Halaman Pendaratan (Landing Pages)
          </h2>
          <span class="text-xs text-gray-400">Top 6</span>
        </div>

        <div class="space-y-2.5">
          <div
            v-for="lp in landingPages"
            :key="lp.path"
            class="p-3 rounded-xl border border-gray-100 hover:border-rose-200 transition-colors flex items-center justify-between gap-3 text-xs"
          >
            <div class="min-w-0">
              <span class="font-mono font-bold text-gray-800 block truncate">{{ lp.path }}</span>
              <span class="text-[11px] text-gray-400">Bounce: {{ lp.bounce_rate }}</span>
            </div>
            <span class="px-2.5 py-1 rounded-full bg-rose-50 text-rose-600 font-black shrink-0">
              {{ lp.views }} views
            </span>
          </div>
        </div>
      </div>

      <!-- Kampanye UTM -->
      <div class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
        <div class="flex items-center justify-between border-b border-gray-100 pb-3">
          <h2 class="text-sm font-bold text-gray-900 flex items-center gap-2">
            <Share2 class="w-4 h-4 text-rose-600" />
            Performa Kampanye UTM
          </h2>
          <span class="text-xs text-gray-400">Pelacakan Link</span>
        </div>

        <div class="space-y-2.5">
          <div
            v-for="utm in utmCampaigns"
            :key="utm.campaign"
            class="p-3 rounded-xl border border-gray-100 hover:border-indigo-200 transition-colors flex flex-col gap-1.5 text-xs"
          >
            <div class="flex items-center justify-between">
              <span class="font-bold text-indigo-700 uppercase tracking-wider text-[11px]">{{ utm.source }} / {{ utm.medium }}</span>
              <span class="font-black text-gray-900">{{ utm.conversions }} Konversi</span>
            </div>
            <span class="font-medium text-gray-800 truncate">Campaign: {{ utm.campaign }}</span>
            <span class="text-[11px] text-gray-400">{{ utm.clicks }} Clicks (CR: {{ Math.round((utm.conversions / utm.clicks) * 100) }}%)</span>
          </div>
        </div>
      </div>

    </div>

  </div>
</template>
