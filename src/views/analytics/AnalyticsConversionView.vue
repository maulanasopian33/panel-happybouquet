<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { apiJson } from '@/lib/apiFetch';
import {
  Filter,
  ShoppingCart,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ShoppingBag,
  ExternalLink,
  MessageCircle,
  CreditCard,
  Percent,
  Layers
} from 'lucide-vue-next';

const selectedRange = ref<'7d' | '30d' | 'today'>('7d');
const loading = ref(true);
const error = ref<string | null>(null);

const summary = ref<any>({
  overall_conversion_rate: '0%',
  total_conversions: 0,
  total_cart_additions: 0,
  cart_abandonment_rate: '0%',
  average_order_value: 'Rp 0',
});

const funnel = ref<any[]>([]);
const productPerformance = ref<any[]>([]);
const channelDistribution = ref<any[]>([]);

// ==================== APEXCHARTS CONFIGURATION ====================
// 1. Horizontal Bar Chart: Corong Belanja 6 Tahap (Shopping Funnel)
const funnelChartSeries = computed(() => [
  {
    name: 'Jumlah Pengguna',
    data: funnel.value.map(f => f.count)
  }
]);

const funnelChartOptions = computed(() => ({
  chart: {
    type: 'bar',
    height: 280,
    toolbar: { show: false },
    fontFamily: 'inherit',
    animations: {
      enabled: true,
      easing: 'easeinout',
      speed: 700
    }
  },
  plotOptions: {
    bar: {
      horizontal: true,
      borderRadius: 6,
      barHeight: '55%',
      distributed: true,
      dataLabels: {
        position: 'bottom'
      }
    }
  },
  colors: ['#059669', '#10b981', '#34d399', '#6ee7b7', '#a7f3d0'],
  dataLabels: {
    enabled: true,
    textAnchor: 'start',
    style: {
      colors: ['#1f2937'],
      fontSize: '11px',
      fontWeight: 700
    },
    formatter: function (val: number, opt: any) {
      const idx = opt.dataPointIndex;
      const step = funnel.value[idx];
      const rateText = step?.rate_from_prev ? ` (${step.rate_from_prev})` : '';
      return `${val.toLocaleString('id-ID')} Pengguna${rateText}`;
    },
    offsetX: 10
  },
  xaxis: {
    categories: funnel.value.map(f => f.name),
    labels: {
      style: { colors: '#9ca3af', fontSize: '11px', fontWeight: 600 },
      formatter: (val: number) => Math.round(val).toLocaleString('id-ID')
    },
    axisBorder: { show: false },
    axisTicks: { show: false }
  },
  yaxis: {
    labels: {
      style: { colors: '#374151', fontSize: '12px', fontWeight: 700 }
    }
  },
  grid: {
    borderColor: '#f3f4f6',
    strokeDashArray: 4
  },
  tooltip: {
    theme: 'light',
    y: {
      formatter: (val: number, opt: any) => {
        const step = funnel.value[opt.dataPointIndex];
        return `${val.toLocaleString('id-ID')} pengguna (Lanjut: ${step?.rate_from_prev || '-'}, Drop: ${step?.drop_off || '-'})`;
      }
    }
  },
  legend: { show: false }
}));

// 2. Donut Chart: Saluran Pemesanan Multi-Channel
const channelDonutSeries = computed(() => {
  if (channelDistribution.value.length === 0) return [1];
  return channelDistribution.value.map(c => Number(c.count) || 0);
});

const channelDonutOptions = computed(() => ({
  chart: {
    type: 'donut',
    height: 240,
    fontFamily: 'inherit'
  },
  labels: channelDistribution.value.length > 0 ? channelDistribution.value.map(c => c.channel) : ['Belum ada pesanan'],
  colors: ['#10b981', '#f43f5e', '#f59e0b', '#3b82f6', '#8b5cf6'],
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
      formatter: (val: number) => `${val.toLocaleString('id-ID')} pesanan`
    }
  },
  plotOptions: {
    pie: {
      donut: {
        size: '68%',
        labels: {
          show: true,
          name: { show: true, fontSize: '11px', color: '#6b7280' },
          value: {
            show: true,
            fontSize: '18px',
            fontWeight: 800,
            formatter: (val: string) => Number(val).toLocaleString('id-ID')
          },
          total: {
            show: true,
            label: 'Total Pesanan',
            fontSize: '11px',
            color: '#9ca3af',
            formatter: () => channelDistribution.value.reduce((n,c)=>n+c.count,0).toLocaleString('id-ID')
          }
        }
      }
    }
  }
}));

const fetchConversionData = async () => {
  loading.value = true;
  error.value = null;
  try {
    const res = await apiJson(`/analytics/conversion?range=${selectedRange.value}`);
    const json = await res.json();
    if (json.status && json.data) {
      summary.value = json.data.summary;
      funnel.value = json.data.funnel || [];
      productPerformance.value = json.data.product_performance || [];
      channelDistribution.value = json.data.channel_distribution || [];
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
  fetchConversionData();
});

const changeRange = (range: '7d' | '30d' | 'today') => {
  selectedRange.value = range;
  fetchConversionData();
};
</script>

<template>
  <div class="p-6 max-w-7xl mx-auto space-y-6 pb-20">
    <!-- Header & Range Switcher -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Filter class="w-7 h-7 text-emerald-600" />
          Konversi &amp; Funnel E-Commerce
        </h1>
        <p class="text-gray-500 text-sm mt-0.5">Analisis corong belanja 6 tahap, titik kebocoran (drop-off), dan performa konversi produk.</p>
      </div>

      <div class="flex items-center gap-2 bg-gray-100 p-1 rounded-xl border border-gray-200 self-start md:self-auto">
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
          @click="changeRange('today')"
          class="px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all"
          :class="selectedRange === 'today' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-800'"
        >
          Hari ini
        </button>
        <button
          @click="fetchConversionData"
          title="Refresh Data"
          class="p-1.5 text-gray-500 hover:text-emerald-600 rounded-lg hover:bg-white transition-all ml-1"
        >
          <RefreshCw class="w-4 h-4" :class="{ 'animate-spin': loading }" />
        </button>
      </div>
    </div>

    <!-- Error Alert -->
    <div v-if="error" class="p-4 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm font-bold">
      {{ error }}
    </div>

    <section class="p-4 border rounded-xl space-y-2">
      <p>Data mengikuti tanggal pembuatan pesanan dan status bayar terkini. Corong hanya menghitung sesi yang dapat dihubungkan.</p>
      <p>Rata-rata konfirmasi awal {{ summary.confirmation_minutes ?? '—' }} menit · Batal {{ summary.cancelled }} · Sesi dengan pembelian ulang {{ summary.repeat_sessions }}</p>
      <p>Kesalahan isian {{ summary.errors?.checkout_validation || 0 }} · Gangguan checkout {{ summary.errors?.checkout_error || 0 }}</p>
      <p v-for="ch in channelDistribution" :key="ch.channel"><strong>{{ ch.channel }}</strong> · Nilai aktif Rp{{ ch.ordered?.toLocaleString('id-ID') }} · Penerimaan Rp{{ ch.received?.toLocaleString('id-ID') }} · Refund Rp{{ ch.refunded?.toLocaleString('id-ID') }}</p>
    </section>
    <!-- Summary Grid -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-1">
        <div class="flex items-center justify-between text-gray-400">
          <span class="text-xs font-bold uppercase tracking-wider">Tingkat Konversi</span>
          <Percent class="w-4 h-4 text-emerald-500" />
        </div>
        <p class="text-2xl font-black text-gray-900">{{ summary.overall_conversion_rate }}</p>
        <span class="text-[11px] text-emerald-600 font-semibold">Sesi yang mencapai pelunasan</span>
      </div>

      <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-1">
        <div class="flex items-center justify-between text-gray-400">
          <span class="text-xs font-bold uppercase tracking-wider">Total Pesanan</span>
          <CheckCircle2 class="w-4 h-4 text-blue-500" />
        </div>
        <p class="text-2xl font-black text-gray-900">{{ summary.total_conversions }}</p>
        <span class="text-[11px] text-blue-600 font-medium">Pesanan lunas</span>
      </div>

      <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-1">
        <div class="flex items-center justify-between text-gray-400">
          <span class="text-xs font-bold uppercase tracking-wider">Tambah ke Keranjang</span>
          <ShoppingCart class="w-4 h-4 text-purple-500" />
        </div>
        <p class="text-2xl font-black text-gray-900">{{ summary.total_cart_additions }}</p>
        <span class="text-[11px] text-purple-600 font-medium">Sesi dengan keranjang</span>
      </div>

      <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-1">
        <div class="flex items-center justify-between text-gray-400">
          <span class="text-xs font-bold uppercase tracking-wider">Keranjang Ditinggal</span>
          <AlertTriangle class="w-4 h-4 text-amber-500" />
        </div>
        <p class="text-2xl font-black text-gray-900">{{ summary.cart_abandonment_rate }}</p>
        <span class="text-[11px] text-amber-600 font-medium">Cart Abandonment Rate</span>
      </div>

      <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-1">
        <div class="flex items-center justify-between text-gray-400">
          <span class="text-xs font-bold uppercase tracking-wider">Rata-rata Nilai Order</span>
          <CreditCard class="w-4 h-4 text-rose-500" />
        </div>
        <p class="text-xl font-black text-gray-900">{{ summary.average_order_value }}</p>
        <span class="text-[11px] text-gray-400 font-medium">AOV (Average Order Value)</span>
      </div>
    </div>

    <!-- Visual 5-Stage Funnel with ApexCharts -->
    <div class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-3">
        <div>
          <h2 class="text-sm font-bold text-gray-900 flex items-center gap-2">
            <Filter class="w-4 h-4 text-emerald-600" />
            Corong Belanja 6 Tahap (ApexCharts Funnel &amp; Drop-off)
          </h2>
          <p class="text-xs text-gray-400 mt-0.5">Mendeteksi pada tahap mana calon pembeli paling banyak membatalkan niat belanja.</p>
        </div>
        <span class="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full self-start sm:self-auto">
          Tingkat Konversi Final: {{ summary.overall_conversion_rate }}
        </span>
      </div>

      <!-- ApexCharts Funnel Bar Chart -->
      <div>
        <div v-if="funnel.length === 0" class="h-64 flex items-center justify-center text-xs text-gray-400 font-semibold">
          Belum ada data aktivitas corong belanja pada rentang waktu ini.
        </div>
        <div v-else>
          <apexchart
            type="bar"
            height="280"
            :options="funnelChartOptions"
            :series="funnelChartSeries"
          />
        </div>
      </div>

      <!-- Funnel Progress Metrics Cards -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2">
        <div
          v-for="step in funnel"
          :key="step.step"
          class="p-3.5 rounded-xl border border-gray-100 bg-gray-50/70 space-y-1.5 transition-all hover:border-gray-200"
        >
          <div class="flex items-center justify-between">
            <span class="w-5 h-5 rounded-full bg-gray-900 text-white font-bold flex items-center justify-center text-[10px]">
              {{ step.step }}
            </span>
            <span class="text-[11px] font-bold text-gray-400">Tahap {{ step.step }}</span>
          </div>
          <p class="font-bold text-gray-800 text-xs truncate">{{ step.name }}</p>
          <p class="text-base font-black text-gray-900">{{ step.count.toLocaleString('id-ID') }}</p>
          <div class="flex items-center gap-2 text-[10px] font-semibold pt-1 border-t border-gray-200/60">
            <span class="text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
              {{ step.rate_from_prev }}
            </span>
            <span v-if="step.step > 1" class="text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded">
              Drop: {{ step.drop_off }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Bottom Matrix: Product Conversion & Multi-Channel Distribution -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      <!-- Product Conversion Performance Table -->
      <div class="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
        <div class="flex items-center justify-between border-b border-gray-100 pb-3">
          <h2 class="text-sm font-bold text-gray-900 flex items-center gap-2">
            <ShoppingBag class="w-4 h-4 text-emerald-600" />
            Matriks Performa Konversi Produk (View-to-Cart)
          </h2>
          <span class="text-xs text-gray-400">Paling Diminati</span>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead>
              <tr class="border-b border-gray-100 text-gray-400 uppercase text-[10px] font-bold">
                <th class="pb-3">Nama Produk</th>
                <th class="pb-3 text-center">Dilihat (Views)</th>
                <th class="pb-3 text-center">Masuk Keranjang</th>
                <th class="pb-3 text-center">Dipesan</th>
                <th class="pb-3 text-right">Tingkat Konversi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-50">
              <tr v-for="prod in productPerformance" :key="prod.id" class="hover:bg-gray-50/80 transition-colors">
                <td class="py-3 font-semibold text-gray-800">{{ prod.name }}</td>
                <td class="py-3 text-center text-gray-600">{{ prod.views }}</td>
                <td class="py-3 text-center text-purple-600 font-bold">{{ prod.cart_adds }}</td>
                <td class="py-3 text-center text-emerald-600 font-black">{{ prod.orders }}</td>
                <td class="py-3 text-right font-black text-gray-900">
                  <span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                    {{ prod.conversion_rate }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Multi-Channel Order Outbound (ApexCharts Donut) -->
      <div class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
        <div class="flex items-center justify-between border-b border-gray-100 pb-3">
          <h2 class="text-sm font-bold text-gray-900 flex items-center gap-2">
            <ExternalLink class="w-4 h-4 text-emerald-600" />
            Saluran Pemesanan (Multi-Channel)
          </h2>
          <span class="text-xs text-gray-400">Distribusi</span>
        </div>

        <div class="pt-1">
          <apexchart
            type="donut"
            height="240"
            :options="channelDonutOptions"
            :series="channelDonutSeries"
          />

          <!-- Detail List Channels -->
          <div class="space-y-2 mt-4 pt-3 border-t border-gray-100">
            <div
              v-for="ch in channelDistribution"
              :key="ch.channel"
              class="p-2.5 rounded-lg border border-gray-100 bg-gray-50/60 flex items-center justify-between text-xs"
            >
              <div class="truncate max-w-[150px]">
                <p class="font-bold text-gray-800 flex items-center gap-1.5">
                  <MessageCircle v-if="ch.channel.includes('WhatsApp')" class="w-3.5 h-3.5 text-emerald-500" />
                  <ShoppingCart v-else-if="ch.channel.includes('Web')" class="w-3.5 h-3.5 text-rose-500" />
                  <ShoppingBag v-else class="w-3.5 h-3.5 text-amber-500" />
                  {{ ch.channel }}
                </p>
                <p class="text-[10px] text-gray-400">{{ ch.percentage }}% dari pesanan · {{ ch.paid }} lunas</p>
              </div>
              <div class="text-right">
                <p class="font-black text-gray-900">{{ ch.count }} Order</p>
                <p class="text-[10px] text-emerald-700 font-bold font-mono">Kas bersih {{ ch.revenue }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>

  </div>
</template>

