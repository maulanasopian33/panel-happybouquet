<template>
  <main class="space-y-6 pb-20">
    <header class="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
      <div class="flex items-start gap-3">
        <button type="button" aria-label="Kembali" @click="router.back()" class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100">
          <ArrowLeft class="h-5 w-5" aria-hidden="true" />
        </button>
        <div class="min-w-0">
          <p class="text-sm font-semibold text-[#85600e]">Penjualan / Pesanan</p>
          <h1 class="mt-1 text-2xl font-bold tracking-tight text-slate-950">Rincian pesanan</h1>
          <p v-if="order" class="mt-1 text-sm text-slate-600">{{ order.order_code }}</p>
        </div>
      </div>
      <div v-if="order" class="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
        <button
          type="button"
          @click="downloadInvoice"
          class="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <FileText class="h-4 w-4" aria-hidden="true" />
          Tagihan / invoice PDF
        </button>
        <span class="inline-flex min-h-10 items-center self-start rounded-full border px-3 text-xs font-semibold" :class="statusColors[order.status] || 'border-slate-200 bg-slate-50 text-slate-700'">
          {{ statusLabel(order.status) }}
        </span>
        <span class="inline-flex min-h-10 items-center self-start rounded-full px-3 text-xs font-semibold" :class="order.payment_status === 'paid' ? 'bg-emerald-50 text-emerald-800' : order.payment_status === 'partial' ? 'bg-amber-50 text-amber-900' : 'bg-slate-100 text-slate-700'">
          {{ paymentLabel(order.payment_status) }}
        </span>
      </div>
    </header>

    <div v-if="loading && !order" class="flex flex-col items-center justify-center py-20 print:hidden">
      <Loader2 class="w-10 h-10 text-rose-500 animate-spin mb-4" />
      <p class="text-gray-500">Memuat rincian pesanan...</p>
    </div>

    <div v-else-if="order" class="grid grid-cols-1 lg:grid-cols-3 gap-8 print:hidden">
      <!-- Main Info -->
      <div class="lg:col-span-2 space-y-6">
        <!-- Order Summary Card -->
        <div class="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
           <h3 class="font-bold text-gray-900 mb-6 flex items-center">
             <ShoppingBag class="w-5 h-5 mr-2 text-rose-500" /> Produk yang dipesan
           </h3>
           <div class="flex items-start space-x-4">
              <div class="w-24 h-24 bg-gray-100 rounded-xl flex items-center justify-center overflow-hidden">
                <Image class="w-8 h-8 text-gray-300" />
              </div>
              <div class="flex-1">
                <div class="flex justify-between">
                   <h4 class="text-lg font-bold text-gray-900">{{ productSummary(order) }}</h4>
                    <p class="font-bold text-gray-900">Rp {{ Number(order.total_price || 0).toLocaleString() }}</p>
                </div>
                <p v-if="!order.is_public" class="text-gray-500 text-sm mt-1">Jumlah: {{ order.quantity }} item</p>
                <div class="mt-4 p-3 bg-gray-50 rounded-lg border border-gray-100">
                   <p class="text-xs font-bold text-gray-400 uppercase mb-1">Catatan pelanggan</p>
                   <p class="text-sm text-gray-700 italic">{{ order.notes || 'Tidak ada catatan.' }}</p>
                </div>
                <div v-if="order.is_public" class="mt-3 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
                  <p v-if="order.recipient?.name"><span class="text-slate-500">Penerima:</span> <span class="font-medium text-slate-900">{{ order.recipient.name }}</span></p>
                  <p v-if="order.recipient?.phone"><span class="text-slate-500">Telepon penerima:</span> <span class="font-medium text-slate-900">{{ order.recipient.phone }}</span></p>
                  <p v-if="order.delivery_address"><span class="text-slate-500">Alamat kirim:</span> <span class="font-medium text-slate-900">{{ order.delivery_address }}</span></p>
                  <p v-if="order.delivery_date"><span class="text-slate-500">Jadwal kirim:</span> <span class="font-medium text-slate-900">{{ formatOrderDate(order.delivery_date) }}<span v-if="order.delivery_slot"> · {{ order.delivery_slot }}</span></span></p>
                  <div v-if="order.payment_status === 'partial'" class="flex justify-between gap-3 border-t border-slate-200 pt-2">
                    <span class="text-slate-500">Sudah dibayar / sisa</span>
                    <span class="text-right font-semibold text-slate-900">{{ formatMoney(order.paid_amount) }} / {{ formatMoney(order.remaining_amount) }}</span>
                  </div>
                </div>
              </div>
           </div>
        </div>

        <!-- Financial Breakdown (Dynamic Profit) -->
        <div v-if="!order.is_public" class="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm overflow-hidden relative">
           <div v-if="order.payment_status !== 'paid'" class="absolute inset-0 bg-white/60 backdrop-blur-[1px] z-10 flex flex-col items-center justify-center p-6 text-center">
              <Lock class="w-10 h-10 text-gray-400 mb-2" />
              <h4 class="font-bold text-gray-900">Rincian laba belum tersedia</h4>
              <p class="text-sm text-gray-500 max-w-xs mt-1">Perhitungan biaya dan laba disimpan setelah pembayaran dikonfirmasi.</p>
           </div>
           
           <h3 class="font-bold text-gray-900 mb-6 flex items-center justify-between">
             <div class="flex items-center">
               <TrendingUp class="w-5 h-5 mr-2 text-emerald-500" /> Analisis laba
             </div>
             <button @click="refreshProfit" class="min-h-11 rounded-lg px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50">Perbarui data</button>
           </h3>

           <div v-if="profitData" class="space-y-4">
              <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div class="p-4 bg-gray-50 rounded-xl border border-gray-100 text-center">
                   <p class="text-xs font-bold text-gray-400 uppercase mb-1">Pendapatan</p>
                   <p class="font-bold text-gray-900">Rp {{ (profitData.revenue || 0).toLocaleString() }}</p>
                </div>
                <div class="p-4 bg-gray-50 rounded-xl border border-gray-100 text-center">
                   <p class="text-xs font-bold text-gray-400 uppercase mb-1">HPP</p>
                   <p class="font-bold text-gray-900">Rp {{ (profitData.cogs || 0).toLocaleString() }}</p>
                </div>
                <div class="p-4 bg-gray-50 rounded-xl border border-gray-100 text-center">
                   <p class="text-xs font-bold text-gray-400 uppercase mb-1">Tenaga kerja</p>
                   <p class="font-bold text-gray-900">Rp {{ (profitData.labor_cost || 0).toLocaleString() }}</p>
                </div>
                <div class="p-4 bg-emerald-50 rounded-xl border border-emerald-100 text-center">
                   <p class="text-xs font-bold text-emerald-600 uppercase mb-1">Laba bersih</p>
                   <p class="font-black text-emerald-700">Rp {{ (profitData.net_profit || 0).toLocaleString() }}</p>
                </div>
              </div>

              <!-- Margin Visual -->
              <div class="mt-6">
                <div class="flex justify-between text-xs font-bold mb-2">
                   <span class="text-gray-500">MARGIN LABA</span>
                   <span class="text-emerald-600">{{ (((profitData.net_profit || 0) / (profitData.revenue || 1)) * 100).toFixed(1) }}%</span>
                </div>
                <div class="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                   <div class="h-full bg-emerald-500 rounded-full" :style="{ width: `${((profitData.net_profit || 0) / (profitData.revenue || 1)) * 100}%` }"></div>
                </div>
              </div>
           </div>
           <div v-else-if="order.payment_status === 'paid'" class="flex justify-center py-10">
              <Loader2 class="w-8 h-8 text-rose-500 animate-spin" />
           </div>
        </div>
      </div>

      <!-- Sidebar Actions -->
      <div class="space-y-6">
        <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" aria-label="Tahap pengerjaan pesanan">
          <h3 class="font-bold text-slate-900">Tahap pengerjaan</h3>
          <p class="mt-2 inline-flex rounded-full border px-3 py-1 text-sm font-semibold" :class="statusColors[order.status] || 'border-slate-200 bg-slate-50 text-slate-700'" role="status" aria-live="polite">
            {{ statusLabel(order.status) }}
          </p>
          <p class="mt-3 text-sm leading-6 text-slate-600">{{ stageGuidance }}</p>
          <button
            v-if="canStartProduction"
            type="button"
            :disabled="actionLoading"
            class="mt-4 min-h-12 w-full rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            @click="handleStatusChange('in_production')"
          >
            Mulai pengerjaan
          </button>
          <button
            v-else-if="canCompleteOrder"
            type="button"
            :disabled="actionLoading"
            class="mt-4 min-h-12 w-full rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            @click="handleStatusChange('completed')"
          >
            Tandai selesai
          </button>
          <template v-if="canCancelOrder">
            <button
              v-if="!showCancelConfirmation"
              type="button"
              class="mt-3 min-h-12 w-full rounded-xl border border-rose-300 px-4 text-sm font-semibold text-rose-800 hover:bg-rose-50"
              @click="showCancelConfirmation = true"
            >
              Batalkan pesanan
            </button>
            <div v-else class="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4" role="group" aria-labelledby="cancel-order-confirmation">
              <p id="cancel-order-confirmation" class="text-sm leading-5 text-rose-900">Batalkan pesanan ini? Tindakan ini tidak dapat dibatalkan.</p>
              <div class="mt-3 flex flex-col gap-2 sm:flex-row">
                <button type="button" class="min-h-11 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700" @click="showCancelConfirmation = false">
                  Kembali
                </button>
                <button type="button" :disabled="actionLoading" class="min-h-11 flex-1 rounded-lg bg-rose-700 px-3 text-sm font-semibold text-white disabled:opacity-50" @click="handleStatusChange('cancelled')">
                  Ya, batalkan
                </button>
              </div>
            </div>
          </template>
        </section>

        <!-- Actions Card -->
        <div class="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-4">
           <h3 class="font-bold text-gray-900 mb-4 flex items-center">
             <Zap class="w-5 h-5 mr-2 text-amber-500" /> Aksi pesanan
           </h3>
           
           <button 
             v-if="order.payment_status === 'unpaid'"
             @click="handleConfirmPayment"
             :disabled="actionLoading"
             class="w-full py-3 bg-rose-600 text-white rounded-xl font-bold hover:bg-rose-700 shadow-lg shadow-rose-100 transition-all flex items-center justify-center disabled:opacity-50"
           >
              <CheckCircle2 class="w-5 h-5 mr-2" /> Konfirmasi pembayaran
           </button>

           <button
             v-if="order.is_public && order.payment_status === 'partial'"
             @click="handleConfirmRemainingPayment"
             :disabled="actionLoading"
             class="w-full min-h-12 rounded-xl bg-slate-900 px-4 font-bold text-white hover:bg-slate-800 disabled:opacity-50"
           >
              Konfirmasi pelunasan
           </button>

           <button 
             v-if="!order.is_public && order.payment_status === 'paid' && hasUnpaidLabor"
             @click="handlePayWorker"
             :disabled="actionLoading"
             class="w-full py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-all flex items-center justify-center disabled:opacity-50"
           >
              <Users class="w-5 h-5 mr-2" /> Bayar biaya tenaga kerja
           </button>
           
           <button 
             v-if="!order.is_public && order.payment_status === 'paid' && userRole === 'admin'"
             @click="isModalOpen = true"
             :disabled="actionLoading"
             class="w-full py-3 bg-white border border-gray-200 text-gray-900 rounded-xl font-bold hover:bg-gray-50 transition-all flex items-center justify-center"
           >
              <Coins class="w-5 h-5 mr-2 text-rose-500" /> Alokasikan laba
           </button>

           <div v-if="!order.is_public && order.payment_status === 'paid' && userRole !== 'admin'" class="p-3 bg-gray-50 border border-gray-100 rounded-xl text-center">
              <p class="text-xs font-bold text-gray-500">Alokasi hanya dapat dilakukan admin.</p>
           </div>

           <div v-if="!order.is_public && order.payment_status === 'paid' && isWorkerPaid" class="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-center">
              <p class="text-xs font-bold text-emerald-700 flex items-center justify-center">
                <Check class="w-4 h-4 mr-1" /> Biaya tenaga kerja telah dibayar
              </p>
           </div>
        </div>

        <!-- Log Info -->
        <div class="bg-gray-50 rounded-2xl p-6 border border-gray-100">
           <h3 class="font-bold text-gray-400 text-xs uppercase tracking-widest mb-4">Informasi pesanan</h3>
           <div class="space-y-3">
              <div class="flex justify-between text-sm">
                <span class="text-gray-500">Dibuat</span>
                <span class="text-gray-900 font-medium">{{ formatOrderDate(order.createdAt || order.created_at, true) }}</span>
              </div>
              <div class="flex justify-between text-sm">
                <span class="text-gray-500">ID pelanggan</span>
                <span class="text-gray-900 font-medium">#{{ order.customer_id }}</span>
              </div>
              <div class="flex justify-between text-sm">
                <span class="text-gray-500">Terakhir diperbarui</span>
                <span class="text-gray-900 font-medium">{{ order.updatedAt ? formatOrderDate(order.updatedAt, true) : 'Belum tersedia' }}</span>
              </div>
           </div>
        </div>
      </div>
    </div>
    <div v-if="detailError" class="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800" role="alert">
      <p>{{ detailError }}</p>
      <button type="button" class="mt-3 min-h-11 rounded-lg border border-rose-300 bg-white px-3 font-semibold text-rose-800" @click="loadOrderDetail">
        Coba muat ulang
      </button>
    </div>

    <!-- Profit Allocation Modal -->
    <div v-if="isModalOpen" class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm" @click.self="isModalOpen = false">
       <div class="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-scale-in">
          <div class="p-6 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
             <div>
                <h2 class="text-xl font-bold text-gray-900">Profit Allocation</h2>
                <p class="text-sm text-gray-500 mt-0.5">Order {{ order?.order_code }}</p>
             </div>
             <button @click="isModalOpen = false" class="p-2 hover:bg-gray-200 rounded-full transition-colors">
                <X class="w-5 h-5 text-gray-500" />
             </button>
          </div>
          
          <div class="p-6 bg-emerald-50 flex justify-between items-center">
             <span class="text-sm font-medium text-emerald-700">Allocatable Net Profit</span>
             <span class="text-2xl font-black text-emerald-800">Rp {{ (profitData?.net_profit || 0).toLocaleString() }}</span>
          </div>

          <div class="p-6 space-y-6">
             <!-- Selection of Fund Accounts would go here -->
             <p class="text-sm text-gray-500 italic">Distribute profit to business funds (Modal Usaha, Owner Profit, etc.)</p>
             
             <div class="space-y-4">
                <div v-for="(alloc, index) in localAllocations" :key="index" class="flex gap-3 items-end">
                   <div class="flex-1">
                      <label class="block text-xs font-bold text-gray-400 uppercase mb-1">Target Fund</label>
                      <select v-model="alloc.fund_account_id" class="w-full px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-rose-500">
                         <option :value="0" disabled>Select account...</option>
                         <option v-for="fund in funds" :key="fund.id" :value="fund.id">{{ fund.name }} (Rp {{ Number(fund.balance || 0).toLocaleString() }})</option>
                      </select>
                   </div>
                   <div class="w-40">
                      <label class="block text-xs font-bold text-gray-400 uppercase mb-1">Amount</label>
                      <input v-model.number="alloc.amount" type="number" class="w-full px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-rose-500" />
                   </div>
                   <button @click="localAllocations.splice(index, 1)" class="p-2.5 text-rose-500 hover:bg-rose-50 rounded-xl transition-colors">
                      <Trash2 class="w-4 h-4" />
                   </button>
                </div>
                
                <button @click="localAllocations.push({ fund_account_id: 0, amount: 0 })" class="flex items-center text-sm font-bold text-rose-600 hover:text-rose-700">
                   <PlusCircle class="w-4 h-4 mr-1" /> Add Allocation
                </button>
             </div>

             <div class="pt-4 border-t border-gray-100 flex justify-between items-center">
                <span class="text-sm font-medium" :class="totalAllocated > (profitData?.net_profit || 0) ? 'text-red-600' : 'text-gray-500'">
                  Total: Rp {{ totalAllocated.toLocaleString() }}
                </span>
                <span v-if="totalAllocated > (profitData?.net_profit || 0)" class="text-xs font-bold text-red-500 uppercase">Excessive Allocation!</span>
             </div>
          </div>

          <div class="p-6 bg-gray-50 flex justify-end">
             <button 
               @click="handleAllocate"
               :disabled="actionLoading || totalAllocated === 0 || totalAllocated > (profitData?.net_profit || 0)"
               class="px-8 py-3 bg-rose-600 text-white rounded-2xl font-bold hover:bg-rose-700 shadow-xl shadow-rose-200 transition-all disabled:opacity-50 disabled:shadow-none"
             >
                <span v-if="actionLoading" class="flex items-center"><Loader2 class="w-4 h-4 mr-2 animate-spin" /> Saving...</span>
                <span v-else>Confirm Allocation</span>
             </button>
          </div>
       </div>
    </div>
  </main>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useFinance } from '@/composables/useFinance';
import { useOrder } from '@/composables/useOrder';
import { useToast } from '@/composables/useToast';
import { invoiceService } from '@/services/invoiceService';
import { ArrowLeft, ShoppingBag, Loader2, Image, TrendingUp, Lock, Zap, CheckCircle2, Users, Coins, Check, X, Trash2, PlusCircle, FileText } from 'lucide-vue-next';

const route = useRoute();
const router = useRouter();
const toast = useToast();
const { getOrderById, updateOrderStatus, confirmPayment, confirmRemainingPayment, payWorkerFees, calculateProfit, allocateProfit } = useOrder();
const { funds, fetchFundsSummary } = useFinance();

const orderId = String(route.params.id);
const order = ref<any>(null);
const profitData = ref<any>(null);
const loading = ref(false);
const actionLoading = ref(false);
const isModalOpen = ref(false);
const showCancelConfirmation = ref(false);
const detailError = ref('');
const isPublicOrder = computed(() => Boolean(order.value?.is_public));

const productSummary = (value: any) => {
  if (Array.isArray(value.items) && value.items.length) {
    return value.items.map((item: any) => `${item.name || item.product_name || 'Produk'} × ${item.quantity || item.qty || 1}`).join(', ');
  }
  return value.product?.name || `Produk #${value.product_id ?? '-'}`;
};
const formatMoney = (value: unknown) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(Number(value) || 0);
const formatOrderDate = (value?: string | Date, includeTime = false) => {
  if (!value) return 'Tanggal tidak tersedia';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Tanggal tidak tersedia';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(includeTime ? { hour: '2-digit', minute: '2-digit' } : {}),
    timeZone: 'Asia/Jakarta',
  }).format(date);
};

const userRole = computed(() => {
  try {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    return user?.role || 'customer';
  } catch {
    return 'customer';
  }
});

const localAllocations = ref<any[]>([{ fund_account_id: 1, amount: 0 }]); // Default to Modal Usaha

const statusColors: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-700 border border-amber-200',
    confirmed: 'bg-blue-100 text-blue-700 border border-blue-200',
    in_production: 'bg-purple-100 text-purple-700 border border-purple-200',
    completed: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
    cancelled: 'bg-red-100 text-red-700 border border-red-200'
};

const statusLabels: Record<string, string> = {
  pending: 'Menunggu pembayaran',
  confirmed: 'Terkonfirmasi',
  in_production: 'Dalam pengerjaan',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};
const statusLabel = (status?: string) => statusLabels[status || ''] || 'Status belum diketahui';
const paymentLabel = (status?: string) =>
  status === 'paid' ? 'Lunas' : status === 'partial' ? 'DP diterima' : status === 'refunded' ? 'Dana dikembalikan' : 'Belum lunas';
const canStartProduction = computed(() => order.value?.status === 'confirmed');
const canCompleteOrder = computed(() =>
  order.value?.status === 'in_production' && order.value?.payment_status === 'paid'
);
const canCancelOrder = computed(() =>
  order.value?.status === 'pending' && order.value?.payment_status !== 'paid'
);
const stageGuidance = computed(() => {
  if (order.value?.status === 'pending') {
    return 'Pesanan menunggu pembayaran. Konfirmasikan pembayaran sebelum mulai menyiapkan buket.';
  }
  if (order.value?.status === 'confirmed') {
    return 'Pembayaran sudah dicatat. Mulai pengerjaan saat tim siap menyiapkan pesanan.';
  }
  if (order.value?.status === 'in_production' && order.value?.payment_status !== 'paid') {
    return 'Pesanan sedang dikerjakan. Catat pelunasan sebelum menandai pesanan selesai.';
  }
  if (order.value?.status === 'in_production') {
    return 'Pesanan sedang dikerjakan. Tandai selesai setelah pesanan siap atau sudah dikirim.';
  }
  if (order.value?.status === 'completed') return 'Pesanan telah selesai.';
  if (order.value?.status === 'cancelled') return 'Pesanan telah dibatalkan.';
  return 'Periksa status pembayaran untuk menentukan langkah berikutnya.';
});

const laborCostItems = computed(() => Array.isArray(order.value?.costItems)
  ? order.value.costItems.filter((item: any) => item.cost_type === 'labor')
  : []);
const hasUnpaidLabor = computed(() => laborCostItems.value.some((item: any) => !item.is_paid));
const isWorkerPaid = computed(() => laborCostItems.value.length > 0 && !hasUnpaidLabor.value);

const totalAllocated = computed(() => localAllocations.value.reduce((s, a) => s + (a.amount || 0), 0));

const loadOrderDetail = async () => {
  loading.value = true;
  detailError.value = '';
  try {
     order.value = await getOrderById(orderId);
     if (order.value?.payment_status === 'paid' && !order.value?.is_public) {
        await refreshProfit();
     }
     if (!order.value?.is_public) await fetchFundsSummary();
  } catch (error) {
     detailError.value = error instanceof Error ? error.message : 'Gagal memuat rincian pesanan.';
     console.error('Failed fetching details', error);
  } finally {
     loading.value = false;
  }
};

onMounted(loadOrderDetail);

const handleStatusChange = async (newStatus: 'in_production' | 'completed' | 'cancelled') => {
    actionLoading.value = true;
    try {
        await updateOrderStatus(orderId, newStatus);
        order.value = await getOrderById(orderId);
        showCancelConfirmation.value = false;
        toast.success(`Tahap pesanan diperbarui: ${statusLabel(newStatus)}.`);
    } catch (err: any) {
        showCancelConfirmation.value = false;
        toast.error(err.message || 'Tahap pesanan gagal diperbarui.');
    } finally {
        actionLoading.value = false;
    }
};

const refreshProfit = async () => {
   try {
      profitData.value = await calculateProfit(orderId);
      // Auto fill first allocation with net profit (snake_case from backend)
      if (localAllocations.value[0].amount === 0) {
         localAllocations.value[0].amount = profitData.value.net_profit;
      }
   } catch (err) {
      console.error(err);
   }
};

const handleConfirmPayment = async () => {
   if (!confirm('Konfirmasi pembayaran pelanggan? Tindakan ini memperbarui kas dan biaya produksi.')) return;
   actionLoading.value = true;
   try {
      await confirmPayment(orderId);
      order.value = await getOrderById(orderId);
      if (!order.value?.is_public) await refreshProfit();
      toast.success('Pembayaran berhasil dikonfirmasi.');
   } catch (err: any) {
      toast.error(err.message || 'Pembayaran gagal dikonfirmasi.');
   } finally {
      actionLoading.value = false;
   }
};

const handleConfirmRemainingPayment = async () => {
   if (!confirm('Konfirmasi pelunasan pesanan ini?')) return;
   actionLoading.value = true;
   try {
      await confirmRemainingPayment(orderId);
      order.value = await getOrderById(orderId);
      toast.success('Pelunasan berhasil dikonfirmasi.');
   } catch (err: any) {
      toast.error(err.message || 'Pelunasan gagal dikonfirmasi.');
   } finally {
      actionLoading.value = false;
   }
};

const handlePayWorker = async () => {
   if (!confirm('Bayar biaya tenaga kerja untuk pesanan ini? Dana akan dipotong dari pos biaya tenaga kerja.')) return;
   actionLoading.value = true;
   try {
      await payWorkerFees(orderId);
      order.value = await getOrderById(orderId);
      toast.success('Worker fees paid successfully!');
   } catch (err: any) {
      toast.error(err.message || 'Failed to pay worker fees');
   } finally {
      actionLoading.value = false;
   }
};

const handleAllocate = async () => {
   const filterAlloc = localAllocations.value.filter(a => a.fund_account_id > 0 && a.amount > 0);
   if (filterAlloc.length === 0) return;
   
   actionLoading.value = true;
   try {
      await allocateProfit(orderId, filterAlloc);
      toast.success('Profit allocated successfully!');
      isModalOpen.value = false;
      await fetchFundsSummary();
   } catch (err: any) {
      toast.error(err.message || 'Failed to allocate profit');
   } finally {
      actionLoading.value = false;
   }
};

const downloadInvoice = () => window.open(invoiceService.downloadUrl(orderId), '_blank', 'noopener');
</script>
