<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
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
  RefreshCw,
  PieChart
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

// ==================== APEXCHARTS CONFIGURATION ====================
// 1. Area Chart: Tren Pageviews & Pengunjung Unik
const trafficChartSeries = computed(() => [
  {
    name: 'Tayangan Halaman (Views)',
    data: trend.value.map(t => t.pageviews)
  },
  {
    name: 'Pengunjung Unik (Visitors)',
    data: trend.value.map(t => t.unique_visitors)
  }
]);

const trafficChartOptions = computed(() => ({
  chart: {
    type: 'area',
    height: 300,
    toolbar: { show: false },
    fontFamily: 'inherit',
    zoom: { enabled: false },
    animations: {
      enabled: true,
      easing: 'easeinout',
      speed: 600
    }
  },
  colors: ['#f43f5e', '#6366f1'],
  fill: {
    type: 'gradient',
    gradient: {
      shadeIntensity: 1,
      opacityFrom: 0.45,
      opacityTo: 0.05,
      stops: [0, 95, 100]
    }
  },
  stroke: {
    curve: 'smooth',
    width: 2.5
  },
  dataLabels: { enabled: false },
  xaxis: {
    categories: trend.value.map(t => {
      if (!t.date) return '';
      const parts = t.date.split('-');
      return parts.length >= 3 ? `${parts[2]}/${parts[1]}` : t.date;
    }),
    labels: {
      style: { colors: '#9ca3af', fontSize: '11px', fontWeight: 600 }
    },
    axisBorder: { show: false },
    axisTicks: { show: false }
  },
  yaxis: {
    labels: {
      style: { colors: '#9ca3af', fontSize: '11px' },
      formatter: (val: number) => Math.round(val).toLocaleString('id-ID')
    }
  },
  grid: {
    borderColor: '#f3f4f6',
    strokeDashArray: 4,
    padding: { left: 10, right: 10 }
  },
  tooltip: {
    shared: true,
    intersect: false,
    theme: 'light',
    y: {
      formatter: (val: number) => `${val.toLocaleString('id-ID')} kunjungan`
    }
  },
  legend: {
    position: 'top',
    horizontalAlign: 'right',
    fontSize: '12px',
    markers: { radius: 12 }
  }
}));

// 2. Donut Chart: Distribusi Sumber Saluran (Channels)
const channelDonutSeries = computed(() => {
  if (channels.value.length === 0) return [1];
  return channels.value.map(c => Number(c.count) || 0);
});

const channelDonutOptions = computed(() => ({
  chart: {
    type: 'donut',
    height: 250,
    fontFamily: 'inherit'
  },
  labels: channels.value.length > 0 ? channels.value.map(c => c.name) : ['Belum ada data'],
  colors: ['#f43f5e', '#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ec4899'],
  stroke: { width: 2, colors: ['#ffffff'] },
  dataLabels: {
    enabled: true,
    formatter: (val: number) => `${Math.round(val)}%`
  },
  legend: {
    position: 'bottom',
    fontSize: '11px',
    markers: { radius: 10 }
  },
  tooltip: {
    y: {
      formatter: (val: number) => `${val.toLocaleString('id-ID')} kunjungan`
    }
  },
  plotOptions: {
    pie: {
      donut: {
        size: '68%',
        labels: {
          show: true,
          name: { show: true, fontSize: '12px', color: '#6b7280' },
          value: {
            show: true,
            fontSize: '18px',
            fontWeight: 800,
            formatter: (val: string) => Number(val).toLocaleString('id-ID')
          },
          total: {
            show: true,
            label: 'Total Kunjungan',
            fontSize: '11px',
            color: '#9ca3af',
            formatter: () => summary.value.total_pageviews.toLocaleString('id-ID')
          }
        }
      }
    }
  }
}));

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
          <ArrowUpRight class="w-3.5 h-3.5" /> Data Realtime Backend
        </span>
      </div>

      <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-1">
        <div class="flex items-center justify-between text-gray-400">
          <span class="text-xs font-bold uppercase tracking-wider">Sesi Kunjungan</span>
          <Compass class="w-4 h-4 text-indigo-500" />
        </div>
        <p class="text-2xl font-black text-gray-900">{{ summary.total_sessions.toLocaleString('id-ID') }}</p>
        <span class="text-[11px] text-indigo-600 font-semibold flex items-center gap-0.5">
          <ArrowUpRight class="w-3.5 h-3.5" /> Total Browsing Sesi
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
        <span class="text-[11px] text-emerald-600 font-medium">Kualitas Trafik Bersih</span>
      </div>
    </div>

    <!-- Main Trend & Channels Section with ApexCharts -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      <!-- Trend Area Chart Card -->
      <div class="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
        <div class="flex items-center justify-between border-b border-gray-100 pb-3">
          <h2 class="text-sm font-bold text-gray-900 flex items-center gap-2">
            <Calendar class="w-4 h-4 text-rose-600" />
            Grafik Tren Kunjungan Harian (ApexCharts)
          </h2>
          <span class="text-xs text-gray-400">Interaktif &amp; Real-time</span>
        </div>

        <!-- ApexCharts Area Chart -->
        <div class="pt-2">
          <div v-if="trend.length === 0" class="h-64 flex items-center justify-center text-xs text-gray-400 font-semibold">
            Belum ada data kunjungan pada periode ini.
          </div>
          <div v-else>
            <apexchart
              type="area"
              height="300"
              :options="trafficChartOptions"
              :series="trafficChartSeries"
            />
          </div>
        </div>
      </div>

      <!-- Akuisisi Saluran (ApexCharts Donut Chart) -->
      <div class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
        <div class="flex items-center justify-between border-b border-gray-100 pb-3">
          <h2 class="text-sm font-bold text-gray-900 flex items-center gap-2">
            <Globe class="w-4 h-4 text-rose-600" />
            Sumber Saluran Trafik
          </h2>
          <span class="text-xs text-gray-400">Distribusi Rasio</span>
        </div>

        <div class="pt-1">
          <apexchart
            type="donut"
            height="260"
            :options="channelDonutOptions"
            :series="channelDonutSeries"
          />

          <!-- Detail List -->
          <div class="space-y-2 mt-4 pt-3 border-t border-gray-100">
            <div v-for="ch in channels.slice(0, 4)" :key="ch.name" class="flex items-center justify-between text-xs">
              <span class="font-bold text-gray-700 truncate max-w-[140px]">{{ ch.name }}</span>
              <span class="font-bold text-gray-900">{{ ch.count }} <span class="text-gray-400 font-normal">({{ ch.percentage }}%)</span></span>
            </div>
          </div>
        </div>
      </div>

    </div>

    <!-- Secondary Grids: Landing Pages & Tech Split -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      <!-- Top Landing Pages -->
      <div class="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
        <div class="flex items-center justify-between border-b border-gray-100 pb-3">
          <h2 class="text-sm font-bold text-gray-900 flex items-center gap-2">
            <Compass class="w-4 h-4 text-rose-600" />
            Halaman Pendaratan Teratas (Top Landing Pages)
          </h2>
          <span class="text-xs text-gray-400">Total Kunjungan</span>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead>
              <tr class="border-b border-gray-100 text-gray-400 uppercase text-[10px] font-bold">
                <th class="pb-3">URL / Jalur Halaman</th>
                <th class="pb-3 text-center">Tayangan</th>
                <th class="pb-3 text-center">Sesi</th>
                <th class="pb-3 text-right">Bounce Rate</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-50">
              <tr v-for="lp in landingPages" :key="lp.path" class="hover:bg-gray-50/80 transition-colors">
                <td class="py-3 font-mono font-bold text-gray-800">{{ lp.path }}</td>
                <td class="py-3 text-center text-gray-700 font-semibold">{{ lp.views.toLocaleString('id-ID') }}</td>
                <td class="py-3 text-center text-indigo-600 font-bold">{{ lp.sessions.toLocaleString('id-ID') }}</td>
                <td class="py-3 text-right">
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold" :class="parseInt(lp.bounce_rate) < 30 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'">
                    {{ lp.bounce_rate }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Devices & Platform Tech Breakdown -->
      <div class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-5">
        <div class="flex items-center justify-between border-b border-gray-100 pb-3">
          <h2 class="text-sm font-bold text-gray-900 flex items-center gap-2">
            <Smartphone class="w-4 h-4 text-rose-600" />
            Perangkat Pengguna
          </h2>
          <span class="text-xs text-gray-400">Hardware</span>
        </div>

        <!-- Devices List -->
        <div class="space-y-3">
          <div v-for="dev in devices" :key="dev.device" class="space-y-1 text-xs">
            <div class="flex items-center justify-between">
              <span class="font-bold text-gray-700">{{ dev.device }}</span>
              <span class="font-black text-gray-900">{{ dev.percentage }}%</span>
            </div>
            <div class="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                class="h-full bg-rose-500 rounded-full transition-all duration-700"
                :style="{ width: `${dev.percentage}%` }"
              ></div>
            </div>
          </div>
        </div>

        <!-- UTM Campaigns (Bila Ada) -->
        <div class="pt-3 border-t border-gray-100 space-y-3">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-gray-900 flex items-center gap-1.5">
              <Share2 class="w-3.5 h-3.5 text-rose-500" />
              Kampanye Promo (UTM)
            </span>
            <span class="text-[10px] text-gray-400">Tracking</span>
          </div>

          <div v-if="utmCampaigns.length === 0" class="text-center py-4 bg-gray-50 rounded-xl text-gray-400 text-xs">
            Belum ada klik dari tautan kampanye UTM.
          </div>
          <div v-else class="space-y-2">
            <div
              v-for="camp in utmCampaigns"
              :key="camp.campaign"
              class="flex items-center justify-between p-2 rounded-lg bg-gray-50 text-xs"
            >
              <div class="truncate max-w-[150px]">
                <p class="font-bold text-gray-800">{{ camp.campaign }}</p>
                <p class="text-[10px] text-gray-400">{{ camp.source }}</p>
              </div>
              <span class="font-black text-rose-600 font-mono">{{ camp.visits }} Kunjungan</span>
            </div>
          </div>
        </div>

      </div>

    </div>

  </div>
</template>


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

