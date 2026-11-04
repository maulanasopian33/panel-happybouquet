<script setup lang="ts">
import { ref, onMounted } from 'vue';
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
  Percent
} from 'lucide-vue-next';

const selectedRange = ref<'7d' | '30d' | 'all'>('7d');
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

const changeRange = (range: '7d' | '30d' | 'all') => {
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
        <p class="text-gray-500 text-sm mt-0.5">Analisis corong belanja 5 tahap, titik kebocoran (drop-off), dan performa konversi produk.</p>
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
          @click="changeRange('all')"
          class="px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all"
          :class="selectedRange === 'all' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-800'"
        >
          Semua Data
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

    <!-- Summary Grid -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-1">
        <div class="flex items-center justify-between text-gray-400">
          <span class="text-xs font-bold uppercase tracking-wider">Tingkat Konversi</span>
          <Percent class="w-4 h-4 text-emerald-500" />
        </div>
        <p class="text-2xl font-black text-gray-900">{{ summary.overall_conversion_rate }}</p>
        <span class="text-[11px] text-emerald-600 font-semibold">Tinggi (Standar E-Com: 2-3%)</span>
      </div>

      <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-1">
        <div class="flex items-center justify-between text-gray-400">
          <span class="text-xs font-bold uppercase tracking-wider">Total Pesanan</span>
          <CheckCircle2 class="w-4 h-4 text-blue-500" />
        </div>
        <p class="text-2xl font-black text-gray-900">{{ summary.total_conversions }}</p>
        <span class="text-[11px] text-blue-600 font-medium">Order Berhasil Masuk</span>
      </div>

      <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-1">
        <div class="flex items-center justify-between text-gray-400">
          <span class="text-xs font-bold uppercase tracking-wider">Tambah ke Keranjang</span>
          <ShoppingCart class="w-4 h-4 text-purple-500" />
        </div>
        <p class="text-2xl font-black text-gray-900">{{ summary.total_cart_additions }}</p>
        <span class="text-[11px] text-purple-600 font-medium">Aktivitas Add to Cart</span>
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

    <!-- Visual 5-Stage Funnel -->
    <div class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-6">
      <div class="flex items-center justify-between border-b border-gray-100 pb-3">
        <div>
          <h2 class="text-sm font-bold text-gray-900 flex items-center gap-2">
            <Filter class="w-4 h-4 text-emerald-600" />
            Corong Belanja 5 Tahap (Shopping Funnel &amp; Drop-off)
          </h2>
          <p class="text-xs text-gray-400 mt-0.5">Mendeteksi pada tahap mana calon pembeli paling banyak membatalkan niat belanja.</p>
        </div>
        <span class="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
          Konversi Akhir: {{ summary.overall_conversion_rate }}
        </span>
      </div>

      <!-- Funnel Progress Bars -->
      <div class="space-y-4 pt-2">
        <div
          v-for="step in funnel"
          :key="step.step"
          class="p-4 rounded-xl border border-gray-100 bg-gray-50/50 space-y-2 transition-all hover:border-gray-200"
        >
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div class="flex items-center gap-2.5">
              <span class="w-6 h-6 rounded-full bg-gray-900 text-white font-bold flex items-center justify-center text-xs">
                {{ step.step }}
              </span>
              <span class="font-bold text-gray-800 text-sm">{{ step.name }}</span>
            </div>
            <div class="flex items-center gap-4 text-xs font-semibold">
              <span class="text-gray-900 font-black text-sm">{{ step.count.toLocaleString('id-ID') }} Pengguna</span>
              <span class="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                Lanjut: {{ step.rate_from_prev }}
              </span>
              <span v-if="step.step > 1" class="text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                Drop: {{ step.drop_off }}
              </span>
            </div>
          </div>

          <!-- Progress Bar -->
          <div class="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
            <div
              class="h-full rounded-full transition-all duration-700"
              :style="{ width: `${Math.max(5, (step.count / (funnel[0]?.count || 1)) * 100)}%`, backgroundColor: step.color }"
            ></div>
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

      <!-- Multi-Channel Order Outbound -->
      <div class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
        <div class="flex items-center justify-between border-b border-gray-100 pb-3">
          <h2 class="text-sm font-bold text-gray-900 flex items-center gap-2">
            <ExternalLink class="w-4 h-4 text-emerald-600" />
            Saluran Pemesanan (Multi-Channel)
          </h2>
          <span class="text-xs text-gray-400">Omset</span>
        </div>

        <div class="space-y-3 pt-1">
          <div
            v-for="ch in channelDistribution"
            :key="ch.channel"
            class="p-3.5 rounded-xl border border-gray-100 bg-gray-50/50 space-y-2 text-xs"
          >
            <div class="flex items-center justify-between">
              <span class="font-bold text-gray-800 flex items-center gap-1.5">
                <MessageCircle v-if="ch.channel.includes('WhatsApp')" class="w-4 h-4 text-emerald-500" />
                <ShoppingCart v-else-if="ch.channel.includes('Web')" class="w-4 h-4 text-rose-500" />
                <ShoppingBag v-else class="w-4 h-4 text-amber-500" />
                {{ ch.channel }}
              </span>
              <span class="font-black text-gray-900">{{ ch.count }} Pesanan</span>
            </div>

            <div class="flex items-center justify-between text-[11px] text-gray-500 pt-1 border-t border-gray-100">
              <span>Porsi: {{ ch.percentage }}%</span>
              <span class="font-bold text-emerald-700 font-mono">{{ ch.revenue }}</span>
            </div>
          </div>
        </div>
      </div>

    </div>

  </div>
</template>
