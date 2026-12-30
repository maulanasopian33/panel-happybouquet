<template>
  <main class="space-y-6 pb-20">
    <header class="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <p class="text-sm font-semibold text-[#85600e]">Penjualan</p>
        <h1 class="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Pesanan</h1>
        <p class="mt-1 text-sm leading-6 text-slate-600">Pantau pelanggan, pembayaran, dan tahap pengerjaan pesanan.</p>
      </div>
      <router-link to="/orders/create" class="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 sm:w-auto">
        <Plus class="h-5 w-5" aria-hidden="true" />
        Catat pesanan manual
      </router-link>
    </header>

    <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm" aria-label="Pencarian dan filter pesanan">
      <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div class="relative w-full lg:max-w-sm">
          <Search class="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Cari kode pesanan atau pelanggan"
            class="min-h-12 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 text-base text-slate-900 placeholder-slate-500 outline-none focus:border-[#85600e] focus:ring-2 focus:ring-amber-100"
          />
        </div>

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:items-center">
          <select
            aria-label="Filter kanal pesanan"
            v-model="filterChannel"
            class="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 focus:border-[#85600e] focus:outline-none focus:ring-2 focus:ring-amber-100 lg:w-auto"
          >
            <option value="all">Semua kanal</option>
            <option value="Web">Web</option>
            <option value="WhatsApp">WhatsApp</option>
            <option value="Shopee">Shopee</option>
            <option value="TikTok">TikTok</option>
            <option value="Direct">Direct / Kasir</option>
            <option value="Reseller">Reseller</option>
          </select>

          <select
            aria-label="Filter status pesanan"
            v-model="filterStatus"
            class="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 focus:border-[#85600e] focus:outline-none focus:ring-2 focus:ring-amber-100 md:hidden"
          >
            <option v-for="(label, status) in queues" :key="status" :value="status">{{ label }}</option>
          </select>
        </div>
      </div>

      <div class="mt-3 hidden flex-wrap items-center gap-2 md:flex" aria-label="Filter cepat status pesanan">
          <button
              v-for="(label, status) in queues" 
              :key="status"
              @click="filterStatus = status"
              :aria-pressed="filterStatus === status"
              class="min-h-10 rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#85600e]"
              :class="filterStatus === status ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'"
           >
              {{ label }}
           </button>
      </div>
    </section>

    <p v-if="error" class="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800" role="alert">{{ error }}</p>
    <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm" aria-label="Daftar pesanan">
      <div v-if="loading" class="flex flex-col items-center justify-center px-4 py-16" role="status" aria-live="polite">
        <Loader2 class="mb-3 h-8 w-8 animate-spin text-[#85600e]" aria-hidden="true" />
        <p class="text-sm text-slate-600">Memuat pesanan…</p>
      </div>

      <div v-else-if="orders.length === 0" class="px-4 py-14 text-center">
        <div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#fbf5e2]">
          <ShoppingBag class="h-8 w-8 text-[#85600e]" aria-hidden="true" />
        </div>
        <h2 class="text-lg font-bold text-slate-900">Belum ada pesanan</h2>
        <p class="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-600">Ubah filter atau catat pesanan manual pertama Anda.</p>
        <router-link to="/orders/create" class="mt-4 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white">
          <Plus class="h-4 w-4" aria-hidden="true" />
          Catat pesanan
        </router-link>
      </div>

      <div v-else>
        <div class="hidden overflow-x-auto md:block">
          <table class="w-full min-w-[980px] text-left">
            <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" class="px-5 py-3">Kode / tanggal</th>
                <th scope="col" class="px-5 py-3">Pelanggan</th>
                <th scope="col" class="px-5 py-3">Kanal</th>
                <th scope="col" class="px-5 py-3 text-right">Total</th>
                <th scope="col" class="px-5 py-3">Tahap</th>
                <th scope="col" class="px-5 py-3">Pembayaran</th>
                <th scope="col" class="px-5 py-3 text-right">Rincian</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="order in orders" :key="order.id" class="hover:bg-slate-50/70">
                <td class="px-5 py-4">
                  <p class="font-semibold text-slate-900">{{ orderCode(order) }}</p>
                  <p class="mt-1 text-xs text-slate-500">{{ formatDate(order.createdAt || order.created_at) }}</p>
                </td>
                <td class="px-5 py-4">
                  <p class="font-medium text-slate-800">{{ customerName(order) }}</p>
                  <p v-if="order.customer_phone || order.customer?.phone" class="mt-1 text-xs text-slate-500">{{ order.customer_phone || order.customer?.phone }}</p>
                </td>
                <td class="px-5 py-4">
                  <span class="inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold" :class="channelColors[order.channel || 'Direct'] || 'border-slate-200 bg-slate-50 text-slate-700'">
                    {{ channelLabel(order.channel) }}
                  </span>
                </td>
                <td class="whitespace-nowrap px-5 py-4 text-right text-sm font-bold tabular-nums text-slate-900">{{ formatMoney(order.total_price) }}</td>
                <td class="px-5 py-4">
                  <span class="inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold" :class="statusColors[order.status] || statusColors.pending">
                    {{ statusLabel(order.status) }}
                  </span>
                </td>
                <td class="px-5 py-4">
                  <span class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold" :class="paymentColors[order.payment_status] || paymentColors.unpaid">
                    {{ paymentLabel(order.payment_status) }}
                  </span>
                </td>
                <td class="px-5 py-4 text-right">
                  <router-link :to="`/orders/${order.id}`" class="inline-flex min-h-11 items-center gap-1 rounded-xl border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                    Rincian <ChevronRight class="h-4 w-4" aria-hidden="true" />
                  </router-link>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <ul class="divide-y divide-slate-100 md:hidden" aria-label="Pesanan">
          <li v-for="order in orders" :key="order.id" class="space-y-3 p-4">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <p class="truncate font-bold text-slate-950">{{ orderCode(order) }}</p>
                <p class="mt-1 text-sm text-slate-500">{{ formatDate(order.createdAt || order.created_at) }}</p>
              </div>
              <span class="shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold" :class="statusColors[order.status] || statusColors.pending">
                {{ statusLabel(order.status) }}
              </span>
            </div>
            <div class="grid grid-cols-2 gap-3 text-sm">
              <div class="min-w-0">
                <p class="text-xs text-slate-500">Pelanggan</p>
                <p class="mt-0.5 truncate font-semibold text-slate-900">{{ customerName(order) }}</p>
              </div>
              <div>
                <p class="text-xs text-slate-500">Pembayaran</p>
                <span class="mt-0.5 inline-flex rounded-full px-2 py-0.5 text-xs font-semibold" :class="paymentColors[order.payment_status] || paymentColors.unpaid">
                  {{ paymentLabel(order.payment_status) }}
                </span>
              </div>
              <div class="col-span-2 min-w-0">
                <p class="text-xs text-slate-500">Produk</p>
                <p class="mt-0.5 truncate font-medium text-slate-800">{{ productSummary(order) }}</p>
              </div>
            </div>
            <div class="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
              <div>
                <p class="text-xs text-slate-500">{{ channelLabel(order.channel) }}</p>
                <p class="mt-0.5 font-bold tabular-nums text-slate-950">{{ formatMoney(order.total_price) }}</p>
              </div>
              <router-link :to="`/orders/${order.id}`" class="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white">
                Lihat rincian <ChevronRight class="h-4 w-4" aria-hidden="true" />
              </router-link>
            </div>
          </li>
        </ul>
      </div>

      <nav v-if="totalOrders > 0" class="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5" aria-label="Halaman pesanan">
        <p class="text-center text-sm text-slate-600 sm:text-left">Halaman {{ page }} dari {{ Math.max(1, Math.ceil(totalOrders / 20)) }} · {{ totalOrders.toLocaleString('id-ID') }} pesanan</p>
        <div class="flex gap-2">
          <button :disabled="loading || page === 1" class="min-h-12 flex-1 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none" @click="loadPage(page - 1)">Sebelumnya</button>
          <button :disabled="loading || page * 20 >= totalOrders" class="min-h-12 flex-1 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none" @click="loadPage(page + 1)">Berikutnya</button>
        </div>
      </nav>
    </section>
  </main>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue';
import { useOrder } from '@/composables/useOrder';
import { 
  Plus, Search, ShoppingBag, Loader2, ChevronRight 
} from 'lucide-vue-next';

const { orders, totalOrders, error, loading, fetchOrders } = useOrder();

onMounted(() => {
   fetchOrders();
});

const searchQuery = ref('');
const filterStatus = ref('all');
const filterChannel = ref('all');

const statusColors: Record<string, string> = {
  pending: 'border-amber-200 bg-amber-50 text-amber-800',
  confirmed: 'border-blue-200 bg-blue-50 text-blue-800',
  in_production: 'border-purple-200 bg-purple-50 text-purple-800',
  completed: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  cancelled: 'border-rose-200 bg-rose-50 text-rose-800',
};

const channelColors: Record<string, string> = {
  Web: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  WhatsApp: 'border-green-200 bg-green-50 text-green-800',
  Shopee: 'border-orange-200 bg-orange-50 text-orange-800',
  TikTok: 'border-purple-200 bg-purple-50 text-purple-800',
  Direct: 'border-slate-200 bg-slate-50 text-slate-700',
  Reseller: 'border-blue-200 bg-blue-50 text-blue-800',
};

const paymentColors: Record<string, string> = {
  paid: 'bg-emerald-50 text-emerald-800',
  partial: 'bg-amber-50 text-amber-800',
  unpaid: 'bg-slate-100 text-slate-700',
};

const queues = {
  all: 'Semua status',
  pending: 'Menunggu pembayaran',
  partial: 'Perlu pelunasan',
  today: 'Kirim hari ini',
  expiring: 'Sisa ≤ 1 jam',
  confirmed: 'Terkonfirmasi',
  in_production: 'Dalam pengerjaan',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};
const page = ref(1);
function loadPage(n: number) {
  page.value = n;
  fetchOrders(n, 20, { q: searchQuery.value.trim(), status: filterStatus.value, channel: filterChannel.value });
}
watch([searchQuery, filterStatus, filterChannel], (_, __, cleanup) => {
  const timer = setTimeout(() => loadPage(1), 250);
  cleanup(() => clearTimeout(timer));
});

const orderCode = (order: any) => order.order_code || order.code || `Pesanan #${order.id}`;
const customerName = (order: any) =>
  order.customer_name || order.customer?.name || `Pelanggan #${order.customer_id ?? '-'}`;
const productSummary = (order: any) => {
  if (order.product?.name) return `${order.product.name} × ${order.quantity || 1}`;
  if (Array.isArray(order.items) && order.items.length) {
    return order.items.map((item: any) => `${item.name || item.product_name || 'Produk'} × ${item.quantity || 1}`).join(', ');
  }
  return `${order.quantity || 1} item`;
};
const statusLabels: Record<string, string> = {
  pending: 'Menunggu pembayaran',
  confirmed: 'Terkonfirmasi',
  in_production: 'Dalam pengerjaan',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};
const paymentLabels: Record<string, string> = {
  paid: 'Lunas',
  partial: 'Sebagian',
  unpaid: 'Belum lunas',
};
const channelLabels: Record<string, string> = {
  Web: 'Web',
  WhatsApp: 'WhatsApp',
  Shopee: 'Shopee',
  TikTok: 'TikTok',
  Direct: 'Direct / Kasir',
  Reseller: 'Reseller',
};
const statusLabel = (status?: string) => statusLabels[status || ''] || 'Status belum diketahui';
const paymentLabel = (status?: string) => paymentLabels[status || ''] || 'Belum diketahui';
const channelLabel = (channel?: string) => channelLabels[channel || 'Direct'] || channel || 'Direct / Kasir';
const formatMoney = (value: string | number) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(Number(value) || 0);
const formatDate = (value?: string) => {
  if (!value) return 'Tanggal tidak tersedia';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Tanggal tidak tersedia';
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(date);
};
</script>
