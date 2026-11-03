<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, watch } from 'vue';
import { io, Socket } from 'socket.io-client';
import PageHeader from '@/components/PageHeader.vue';
import { analyticsService, type AnalyticsOverview } from '@/services/analyticsService';
import { useToast } from '@/composables/useToast';
import { Line, Doughnut } from 'vue-chartjs';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler,
} from 'chart.js';
import {
  Users,
  Bot,
  Activity,
  Globe,
  Smartphone,
  Monitor,
  Shield,
  ShieldAlert,
  ShieldCheck,
  RefreshCw,
  ExternalLink,
  Copy,
  Check,
  ShoppingBag,
  Clock,
  Search,
  Filter,
  Eye,
  Zap,
} from 'lucide-vue-next';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, ArcElement, Filler);

const toast = useToast();

// Tab state: 'visitors' (Real Humans) | 'bots' (Bot Intelligence)
const activeTab = ref<'visitors' | 'bots'>('visitors');

// Realtime socket state
const isConnected = ref(false);
const lastUpdated = ref<string>('-');
let socket: Socket | null = null;

// Metrics state
const activeVisitors = ref(0);
const activeBots = ref(0);
const topProducts = ref<{ url: string; views: number }[]>([]);
const topBotUrls = ref<{ url: string; count: number }[]>([]);
const trafficHistory = ref<{ time: string; count: number }[]>([]);
const deviceStats = ref<{ type: string; count: number }[]>([]);

// Overview & Historical state
const overview = ref<AnalyticsOverview | null>(null);
const loadingOverview = ref(false);

// Bot & Visitor logs table state
const botLogs = ref<any[]>([]);
const visitorLogs = ref<any[]>([]);
const loadingLogs = ref(false);
const botSearchQuery = ref('');
const botCategoryFilter = ref('all');
const copiedIp = ref<string | null>(null);

// Charts Computed
const lineChartData = computed(() => ({
  labels: trafficHistory.value.map((t) => t.time),
  datasets: [
    {
      label: 'Pengunjung Manusia Nyata',
      backgroundColor: 'rgba(244, 63, 94, 0.15)',
      borderColor: '#f43f5e',
      borderWidth: 2,
      data: trafficHistory.value.map((t) => t.count),
      fill: true,
      tension: 0.35,
      pointRadius: 2,
      pointHoverRadius: 5,
    },
  ],
}));

const lineChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: '#0f172a',
      titleColor: '#f8fafc',
      bodyColor: '#cbd5e1',
      padding: 10,
      cornerRadius: 8,
    },
  },
  scales: {
    y: {
      beginAtZero: true,
      grid: { color: 'rgba(226, 232, 240, 0.6)' },
      ticks: { precision: 0 },
    },
    x: {
      grid: { display: false },
    },
  },
};

const doughnutChartData = computed(() => {
  const labels = deviceStats.value.length ? deviceStats.value.map((d) => d.type) : ['Desktop', 'Mobile'];
  const counts = deviceStats.value.length ? deviceStats.value.map((d) => d.count) : [0, 0];
  return {
    labels,
    datasets: [
      {
        backgroundColor: ['#f43f5e', '#3b82f6', '#10b981', '#f59e0b'],
        borderWidth: 2,
        borderColor: '#ffffff',
        data: counts,
      },
    ],
  };
});

const doughnutChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: 'bottom' as const },
  },
};

// Filtered bot logs
const filteredBotLogs = computed(() => {
  let list = botLogs.value;
  if (botCategoryFilter.value !== 'all') {
    list = list.filter((b) => b.bot_category === botCategoryFilter.value);
  }
  if (botSearchQuery.value.trim()) {
    const q = botSearchQuery.value.toLowerCase();
    list = list.filter(
      (b) =>
        (b.ip_address || b.ip || '').toLowerCase().includes(q) ||
        (b.bot_name || '').toLowerCase().includes(q) ||
        (b.url || '').toLowerCase().includes(q) ||
        (b.user_agent || '').toLowerCase().includes(q)
    );
  }
  return list;
});

// Fetch historical overview and logs
const loadOverview = async () => {
  loadingOverview.value = true;
  try {
    const data = await analyticsService.getOverview();
    overview.value = data;
    if (data.real_visitors) {
      if (!topProducts.value.length && data.real_visitors.top_pages) {
        topProducts.value = data.real_visitors.top_pages;
      }
    }
  } catch (err: any) {
    // Silent fallback
  } finally {
    loadingOverview.value = false;
  }
};

const loadBotLogs = async () => {
  loadingLogs.value = true;
  try {
    const data = await analyticsService.getBotLogs(1, 30);
    botLogs.value = data.logs || [];
  } catch (err: any) {
    // Silent
  } finally {
    loadingLogs.value = false;
  }
};

const loadVisitorLogs = async () => {
  loadingLogs.value = true;
  try {
    const data = await analyticsService.getVisitorLogs(1, 30);
    visitorLogs.value = data.logs || [];
  } catch (err: any) {
    // Silent
  } finally {
    loadingLogs.value = false;
  }
};

const refreshAll = async () => {
  await Promise.all([loadOverview(), loadBotLogs(), loadVisitorLogs()]);
  toast.success('Data analitik berhasil dimutakhirkan');
};

const copyIp = (ip: string) => {
  navigator.clipboard.writeText(ip);
  copiedIp.value = ip;
  toast.success(`IP ${ip} berhasil disalin`);
  setTimeout(() => {
    copiedIp.value = null;
  }, 2000);
};

const threatBadge = (level: string) => {
  switch (level?.toLowerCase()) {
    case 'high':
      return 'bg-rose-100 text-rose-700 border-rose-200';
    case 'medium':
      return 'bg-amber-100 text-amber-700 border-amber-200';
    case 'low':
      return 'bg-sky-100 text-sky-700 border-sky-200';
    default:
      return 'bg-emerald-100 text-emerald-700 border-emerald-200';
  }
};

const threatIcon = (level: string) => {
  switch (level?.toLowerCase()) {
    case 'high':
      return ShieldAlert;
    case 'medium':
      return Shield;
    default:
      return ShieldCheck;
  }
};

onMounted(() => {
  loadOverview();
  loadBotLogs();
  loadVisitorLogs();

  const API_URL = import.meta.env.VITE_API_URL || '/api';
  const rawCookie = document.cookie.split('; ').find((r) => r.startsWith('hb_token='));
  const cookieToken = rawCookie ? rawCookie.split('=')[1] : '';
  const token = cookieToken || localStorage.getItem('token') || '';

  socket = io(API_URL.replace(/\/api$/, ''), {
    reconnectionDelayMax: 10000,
    transports: ['websocket', 'polling'],
    withCredentials: true,
    auth: { token: token ? `Bearer ${token}` : '' },
  });

  socket.on('connect', () => {
    isConnected.value = true;
    socket?.emit('join_admin_analytics');
  });

  socket.on('disconnect', () => {
    isConnected.value = false;
  });

  socket.on('analytics_update', (data: any) => {
    activeVisitors.value = data.activeVisitors || 0;
    activeBots.value = data.activeBots || 0;
    if (data.topProducts) topProducts.value = data.topProducts;
    if (data.topBotUrls) topBotUrls.value = data.topBotUrls;
    if (data.trafficHistory) trafficHistory.value = data.trafficHistory;
    if (data.deviceStats) deviceStats.value = data.deviceStats;
    lastUpdated.value = new Date(data.timestamp).toLocaleTimeString('id-ID');
  });
});

onUnmounted(() => {
  if (socket) {
    socket.disconnect();
  }
});

watch(activeTab, (tab) => {
  if (tab === 'bots' && !botLogs.value.length) {
    loadBotLogs();
  } else if (tab === 'visitors' && !visitorLogs.value.length) {
    loadVisitorLogs();
  }
});
</script>

<template>
  <div class="space-y-6 pb-20">
    <!-- Header Page -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <PageHeader
        title="Analisis Trafik & Pengunjung"
        subtitle="Pantau interaksi pengunjung nyata (real human) tanpa bias bot, serta pemantauan crawler & scraper"
        :breadcrumbs="[]"
      />
      <div class="flex items-center gap-3 shrink-0">
        <button
          @click="refreshAll"
          :disabled="loadingOverview"
          class="inline-flex items-center gap-2 px-3.5 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl shadow-xs hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': loadingOverview }" />
          Segarkan Data
        </button>
        <div
          class="px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 border"
          :class="isConnected ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'"
        >
          <span class="w-2 h-2 rounded-full" :class="isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'"></span>
          {{ isConnected ? 'Live Realtime Aktif' : 'Terputus' }}
        </div>
      </div>
    </div>

    <!-- Navigation Tabs Switcher -->
    <div class="flex items-center gap-2 border-b border-slate-200 dark:border-slate-700">
      <button
        @click="activeTab = 'visitors'"
        class="inline-flex items-center gap-2 py-3 px-4 text-sm font-black uppercase tracking-wider border-b-2 transition-all cursor-pointer"
        :class="
          activeTab === 'visitors'
            ? 'border-rose-600 text-rose-600'
            : 'border-transparent text-slate-500 hover:text-slate-800'
        "
      >
        <Users class="w-4 h-4" />
        Pengunjung Asli (Real Visitors)
        <span class="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-600">
          {{ activeVisitors }} Aktif
        </span>
      </button>

      <button
        @click="activeTab = 'bots'"
        class="inline-flex items-center gap-2 py-3 px-4 text-sm font-black uppercase tracking-wider border-b-2 transition-all cursor-pointer"
        :class="
          activeTab === 'bots'
            ? 'border-indigo-600 text-indigo-600'
            : 'border-transparent text-slate-500 hover:text-slate-800'
        "
      >
        <Bot class="w-4 h-4" />
        Intelijen Bot & Crawler
        <span
          class="px-2 py-0.5 rounded-full text-xs font-bold"
          :class="activeBots > 0 ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-600'"
        >
          {{ activeBots }} Terdeteksi
        </span>
      </button>
    </div>

    <!-- ═══════════════════════════════════════════════════════════════════ -->
    <!-- TAB 1: PENGUNJUNG MANUSIA ASLI (REAL VISITORS)                     -->
    <!-- ═══════════════════════════════════════════════════════════════════ -->
    <div v-if="activeTab === 'visitors'" class="space-y-6">
      <!-- 4 KPI Cards -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <!-- Live Real Visitors -->
        <div class="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs relative overflow-hidden">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-slate-500 uppercase tracking-wider">Pengunjung Realtime</span>
            <span class="relative flex h-3 w-3">
              <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span class="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
          </div>
          <div class="mt-3 flex items-baseline gap-2">
            <span class="text-3xl font-black text-slate-900 tabular-nums">{{ activeVisitors }}</span>
            <span class="text-xs text-slate-500">orang di situs</span>
          </div>
          <p class="mt-2 text-[11px] text-emerald-600 font-bold flex items-center gap-1">
            <Zap class="w-3 h-3" /> 100% Manusia Asli (Bot Terisolasi)
          </p>
        </div>

        <!-- Total Pageviews Hari Ini -->
        <div class="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-slate-500 uppercase tracking-wider">Kunjungan Halaman</span>
            <Eye class="w-4 h-4 text-rose-500" />
          </div>
          <div class="mt-3 flex items-baseline gap-2">
            <span class="text-3xl font-black text-slate-900 tabular-nums">
              {{ overview?.real_visitors?.total_today || topProducts.reduce((acc, p) => acc + p.views, 0) }}
            </span>
            <span class="text-xs text-slate-500">pageviews hari ini</span>
          </div>
          <p class="mt-2 text-[11px] text-slate-400">Trafik organik & rujukan toko</p>
        </div>

        <!-- Konversi / Tindakan Utama -->
        <div class="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-slate-500 uppercase tracking-wider">Aksi Konversi</span>
            <ShoppingBag class="w-4 h-4 text-emerald-500" />
          </div>
          <div class="mt-3 flex items-baseline gap-2">
            <span class="text-3xl font-black text-emerald-600 tabular-nums">
              {{ overview?.real_visitors?.top_actions?.reduce((acc, a) => acc + a.count, 0) || 0 }}
            </span>
            <span class="text-xs text-slate-500">interaksi konversi</span>
          </div>
          <p class="mt-2 text-[11px] text-slate-400">Klik WhatsApp & Keranjang</p>
        </div>

        <!-- Perangkat Terpopuler -->
        <div class="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-slate-500 uppercase tracking-wider">Perangkat Utama</span>
            <Smartphone class="w-4 h-4 text-sky-500" />
          </div>
          <div class="mt-3 flex items-baseline gap-2">
            <span class="text-3xl font-black text-slate-900 uppercase">
              {{ deviceStats[0]?.type || 'Mobile' }}
            </span>
            <span class="text-xs text-slate-500">dominan</span>
          </div>
          <p class="mt-2 text-[11px] text-slate-400">Akses pelanggan buket</p>
        </div>
      </div>

      <!-- Charts Section (Traffic Line + Device Doughnut) -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Live Traffic Line Chart -->
        <div class="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col min-h-[320px]">
          <div class="flex items-center justify-between mb-4">
            <div>
              <h3 class="text-sm font-bold text-slate-900">Aktivitas Trafik Pengunjung Nyata</h3>
              <p class="text-xs text-slate-500">Pembaruan fluktuasi pengunjung setiap 5 detik</p>
            </div>
            <span class="text-xs font-mono text-slate-400">{{ lastUpdated }}</span>
          </div>
          <div class="flex-1 relative">
            <Line v-if="trafficHistory.length > 0" :data="lineChartData" :options="lineChartOptions" />
            <div v-else class="absolute inset-0 flex items-center justify-center text-xs text-slate-400">
              Menunggu transmisi data pengunjung...
            </div>
          </div>
        </div>

        <!-- Device Distribution -->
        <div class="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col min-h-[320px]">
          <div class="mb-4">
            <h3 class="text-sm font-bold text-slate-900">Distribusi Perangkat</h3>
            <p class="text-xs text-slate-500">Proporsi Mobile vs Desktop</p>
          </div>
          <div class="flex-1 relative flex items-center justify-center">
            <Doughnut v-if="deviceStats.length > 0" :data="doughnutChartData" :options="doughnutChartOptions" />
            <div v-else class="text-xs text-slate-400">Menunggu data perangkat...</div>
          </div>
        </div>
      </div>

      <!-- Tables Grid: Top Pages & Top Actions -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Halaman Buket Terpopuler -->
        <div class="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
          <h3 class="text-sm font-bold text-slate-900 mb-1">Halaman / Produk Terpopuler</h3>
          <p class="text-xs text-slate-500 mb-4">Halaman yang paling banyak dibaca oleh pengunjung manusia</p>

          <div v-if="topProducts.length === 0" class="py-10 text-center text-xs text-slate-400">
            Belum ada data kunjungan hari ini.
          </div>
          <div v-else class="overflow-x-auto">
            <table class="w-full text-left">
              <thead>
                <tr class="border-b border-slate-100 text-[11px] font-black uppercase tracking-wider text-slate-400">
                  <th class="pb-2">Path URL</th>
                  <th class="pb-2 text-right">Tayangan</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 text-xs">
                <tr v-for="(prod, i) in topProducts" :key="i" class="hover:bg-slate-50/50">
                  <td class="py-2.5 font-medium text-slate-800 truncate max-w-[280px]" :title="prod.url">
                    {{ prod.url }}
                  </td>
                  <td class="py-2.5 text-right font-bold text-rose-600 tabular-nums">
                    {{ prod.views }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Aksi & Konversi Pelanggan -->
        <div class="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
          <h3 class="text-sm font-bold text-slate-900 mb-1">Aksi & Event Konversi</h3>
          <p class="text-xs text-slate-500 mb-4">Tindakan penting yang dilakukan pembeli di website</p>

          <div v-if="!overview?.real_visitors?.top_actions?.length" class="py-10 text-center text-xs text-slate-400">
            Belum ada interaksi tombol tercatat hari ini.
          </div>
          <div v-else class="space-y-3">
            <div
              v-for="act in overview.real_visitors.top_actions"
              :key="act.name"
              class="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100"
            >
              <div class="flex items-center gap-2">
                <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span class="text-xs font-bold text-slate-800">{{ act.name }}</span>
              </div>
              <span class="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-xs font-black text-slate-900 tabular-nums">
                {{ act.count }} kali
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Live Stream: Aktivitas Pengunjung Terkini -->
      <div class="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
        <h3 class="text-sm font-bold text-slate-900 mb-1">Stream Aktivitas Pengunjung Terkini (Feed)</h3>
        <p class="text-xs text-slate-500 mb-4">Aktivitas real-time pengunjung manusia tanpa delay</p>

        <div v-if="!overview?.real_visitors?.recent_feed?.length && !visitorLogs.length" class="py-10 text-center text-xs text-slate-400">
          Menunggu aktivitas pengunjung baru...
        </div>
        <div v-else class="divide-y divide-slate-100">
          <div
            v-for="(item, idx) in (overview?.real_visitors?.recent_feed || visitorLogs).slice(0, 8)"
            :key="idx"
            class="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
          >
            <div class="flex items-center gap-3">
              <span class="p-2 rounded-lg bg-rose-50 text-rose-600">
                <Globe class="w-4 h-4" />
              </span>
              <div>
                <p class="text-xs font-bold text-slate-800">
                  {{ item.url }}
                  <span v-if="item.event_name" class="ml-2 px-2 py-0.5 rounded text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {{ item.event_name }}
                  </span>
                </p>
                <p class="text-[11px] text-slate-400 mt-0.5">
                  {{ item.city || 'Indonesia' }} • {{ item.browser }} • {{ item.device_type }}
                </p>
              </div>
            </div>
            <span class="text-[10px] font-mono text-slate-400">
              {{ item.timestamp ? new Date(item.timestamp).toLocaleTimeString('id-ID') : '-' }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- ═══════════════════════════════════════════════════════════════════ -->
    <!-- TAB 2: INTELIJEN BOT & CRAWLER (BOT INTELLIGENCE)                  -->
    <!-- ═══════════════════════════════════════════════════════════════════ -->
    <div v-else-if="activeTab === 'bots'" class="space-y-6">
      <!-- 4 KPI Cards Bot -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <!-- Bot Aktif Saat Ini -->
        <div class="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-slate-500 uppercase tracking-wider">Bot Aktif Sekarang</span>
            <Bot class="w-4 h-4 text-indigo-500" />
          </div>
          <div class="mt-3 flex items-baseline gap-2">
            <span class="text-3xl font-black text-slate-900 tabular-nums">{{ activeBots }}</span>
            <span class="text-xs text-slate-500">crawler terhubung</span>
          </div>
          <p class="mt-2 text-[11px] text-indigo-600 font-bold">Terpisah dari Metrik Manusia</p>
        </div>

        <!-- Total Permintaan Bot -->
        <div class="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Request Bot</span>
            <Shield class="w-4 h-4 text-slate-400" />
          </div>
          <div class="mt-3 flex items-baseline gap-2">
            <span class="text-3xl font-black text-slate-900 tabular-nums">
              {{ overview?.bot_intelligence?.total_today || botLogs.length }}
            </span>
            <span class="text-xs text-slate-500">hits hari ini</span>
          </div>
          <p class="mt-2 text-[11px] text-slate-400">Diisolasi otomatis</p>
        </div>

        <!-- Good Bots (Mesin Pencari) -->
        <div class="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-slate-500 uppercase tracking-wider">Mesin Pencari (SEO)</span>
            <ShieldCheck class="w-4 h-4 text-emerald-500" />
          </div>
          <div class="mt-3 flex items-baseline gap-2">
            <span class="text-3xl font-black text-emerald-600 tabular-nums">
              {{ overview?.bot_intelligence?.top_categories?.find(c => c.name === 'search_engine')?.count || 0 }}
            </span>
            <span class="text-xs text-slate-500">Google / Bing hits</span>
          </div>
          <p class="mt-2 text-[11px] text-emerald-600">Aman & Menguntungkan</p>
        </div>

        <!-- Scraper & Security Scanners -->
        <div class="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-slate-500 uppercase tracking-wider">Scraper & Scanner</span>
            <ShieldAlert class="w-4 h-4 text-rose-500" />
          </div>
          <div class="mt-3 flex items-baseline gap-2">
            <span class="text-3xl font-black text-rose-600 tabular-nums">
              {{ overview?.bot_intelligence?.top_categories?.find(c => ['scraper_cli', 'security_scanner'].includes(c.name))?.count || 0 }}
            </span>
            <span class="text-xs text-slate-500">potensi ancaman</span>
          </div>
          <p class="mt-2 text-[11px] text-rose-600 font-bold">Pantau untuk Diblokir</p>
        </div>
      </div>

      <!-- Bot Targets & Names -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Target URL yang Sering Di-Scan -->
        <div class="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
          <h3 class="text-sm font-bold text-slate-900 mb-1">Target URL yang Sering Di-Crawl</h3>
          <p class="text-xs text-slate-500 mb-4">Halaman yang menjadi incaran bot dan scraper</p>

          <div v-if="!topBotUrls.length" class="py-10 text-center text-xs text-slate-400">
            Belum ada aktivitas crawl terdeteksi.
          </div>
          <div v-else class="overflow-x-auto">
            <table class="w-full text-left">
              <thead>
                <tr class="border-b border-slate-100 text-[11px] font-black uppercase tracking-wider text-slate-400">
                  <th class="pb-2">Path URL</th>
                  <th class="pb-2 text-right">Frekuensi Crawl</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 text-xs">
                <tr v-for="(b, idx) in topBotUrls" :key="idx">
                  <td class="py-2.5 font-mono text-slate-800 truncate max-w-[280px]" :title="b.url">
                    {{ b.url }}
                  </td>
                  <td class="py-2.5 text-right font-bold text-indigo-600 tabular-nums">
                    {{ b.count }} kali
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Nama Bot Teridentifikasi -->
        <div class="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
          <h3 class="text-sm font-bold text-slate-900 mb-1">Bot Teridentifikasi</h3>
          <p class="text-xs text-slate-500 mb-4">Crawler dan tools yang mengunjungi website</p>

          <div v-if="!overview?.bot_intelligence?.top_bot_names?.length" class="py-10 text-center text-xs text-slate-400">
            Belum ada nama bot tercatat.
          </div>
          <div v-else class="space-y-3">
            <div
              v-for="bot in overview.bot_intelligence.top_bot_names"
              :key="bot.name"
              class="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100"
            >
              <div class="flex items-center gap-2">
                <Bot class="w-4 h-4 text-indigo-600" />
                <span class="text-xs font-bold text-slate-800">{{ bot.name }}</span>
              </div>
              <span class="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-xs font-black text-slate-900 tabular-nums">
                {{ bot.count }} request
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Tabel Lengkap Log Bot & Rekomendasi Tindakan -->
      <div class="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 class="text-sm font-bold text-slate-900">Log Deteksi Bot & Rekomendasi Tindakan</h3>
            <p class="text-xs text-slate-500">Evaluasi apakah bot aman (SEO) atau perlu diblokir di Cloudflare/Firewall</p>
          </div>

          <!-- Filter Toolbar -->
          <div class="flex items-center gap-3">
            <div class="relative">
              <Search class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                v-model="botSearchQuery"
                type="text"
                placeholder="Cari IP, bot, atau path..."
                class="pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-indigo-500 w-52"
              />
            </div>
            <select
              v-model="botCategoryFilter"
              class="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 focus:outline-hidden"
            >
              <option value="all">Semua Kategori</option>
              <option value="search_engine">Search Engine (Google/Bing)</option>
              <option value="social_preview">Social Preview (WA/FB)</option>
              <option value="seo_crawler">SEO Crawler (Ahrefs/Semrush)</option>
              <option value="scraper_cli">Scraper & CLI (Curl/Python)</option>
              <option value="security_scanner">Security Scanner (Bahaya)</option>
            </select>
          </div>
        </div>

        <div v-if="filteredBotLogs.length === 0" class="py-12 text-center text-xs text-slate-400">
          Tidak ada log bot yang cocok dengan kriteria filter.
        </div>

        <div v-else class="overflow-x-auto">
          <table class="w-full text-left">
            <thead>
              <tr class="border-b border-slate-100 text-[11px] font-black uppercase tracking-wider text-slate-400">
                <th class="pb-3">Waktu</th>
                <th class="pb-3">IP Address</th>
                <th class="pb-3">Nama Bot</th>
                <th class="pb-3">Kategori</th>
                <th class="pb-3">Target Path</th>
                <th class="pb-3">Rekomendasi Tindakan</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 text-xs">
              <tr v-for="(bot, i) in filteredBotLogs" :key="i" class="hover:bg-slate-50/70">
                <td class="py-3 font-mono text-slate-400 whitespace-nowrap">
                  {{ bot.timestamp ? new Date(bot.timestamp).toLocaleTimeString('id-ID') : '-' }}
                </td>
                <td class="py-3 whitespace-nowrap">
                  <div class="flex items-center gap-1.5">
                    <span class="font-mono text-slate-800 font-bold">{{ bot.ip_address || bot.ip }}</span>
                    <button
                      @click="copyIp(bot.ip_address || bot.ip)"
                      class="text-slate-400 hover:text-slate-600 cursor-pointer p-1"
                      title="Salin IP untuk diblokir"
                    >
                      <Check v-if="copiedIp === (bot.ip_address || bot.ip)" class="w-3.5 h-3.5 text-emerald-600" />
                      <Copy v-else class="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
                <td class="py-3 whitespace-nowrap">
                  <span class="font-bold text-slate-900">{{ bot.bot_name || 'Generic Bot' }}</span>
                </td>
                <td class="py-3 whitespace-nowrap">
                  <span
                    class="px-2 py-0.5 rounded-md text-[10px] font-black uppercase border"
                    :class="threatBadge(bot.threat_level)"
                  >
                    {{ bot.bot_category || 'scraper' }}
                  </span>
                </td>
                <td class="py-3 font-mono text-slate-700 truncate max-w-[200px]" :title="bot.url">
                  {{ bot.url }}
                </td>
                <td class="py-3 text-[11px]">
                  <span
                    class="font-medium"
                    :class="bot.threat_level === 'high' ? 'text-rose-600 font-bold' : (bot.threat_level === 'medium' ? 'text-amber-700' : 'text-slate-600')"
                  >
                    {{ bot.action_recommendation || 'Biarkan (Crawler wajar)' }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
