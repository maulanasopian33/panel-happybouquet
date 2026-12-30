<template>
  <div class="space-y-6 animate-fade-in pb-20">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
      <div>
        <h1 class="text-3xl font-heading font-bold text-slate-900 tracking-tight">Orders</h1>
        <p class="text-sm font-medium text-slate-500 mt-1">Manage all incoming bouquet orders across channels.</p>
      </div>
      <div class="flex items-center space-x-3 w-full sm:w-auto">
        <!-- Add Order Button -->
        <router-link to="/orders/create" class="flex-1 sm:flex-none flex justify-center items-center px-5 py-2.5 bg-linear-to-r from-rose-500 to-rose-600 text-white rounded-xl hover:shadow-glow-rose transition-all font-bold active:scale-95 border border-rose-400/30">
          <Plus class="w-5 h-5 mr-2" />
          New Order
        </router-link>
      </div>
    </div>

    <!-- Filters & Search -->
    <div class="glass p-4 rounded-2xl flex flex-col md:flex-row gap-4 items-center justify-between border border-white/60">
      <div class="relative w-full md:w-80">
        <Search class="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
        <input 
          v-model="searchQuery" 
          type="text" 
          placeholder="Cari nomor atau nama" 
          class="w-full pl-11 pr-4 py-2.5 bg-white/50 border border-slate-200/60 text-slate-900 placeholder-slate-400 rounded-xl focus:outline-none focus:ring-4 focus:ring-rose-500/10 focus:border-rose-400 transition-all font-medium text-sm"
        >
      </div>
      
      <div class="flex flex-wrap items-center gap-3 w-full md:w-auto">
        <!-- Channel Filter (T13: Multi-Channel Order Filtering) -->
        <select 
          aria-label="Kanal" v-model="filterChannel" 
          class="px-3.5 py-2.5 bg-white/80 border border-slate-200/60 text-slate-800 rounded-xl text-xs font-bold focus:outline-none focus:ring-4 focus:ring-rose-500/10 focus:border-rose-400 transition-all cursor-pointer shadow-xs"
        >
          <option value="all">Semua Channel</option>
          <option value="Web">🌐 Web</option>
          <option value="WhatsApp">💬 WhatsApp</option>
          <option value="Shopee">🛒 Shopee</option>
          <option value="TikTok">🎵 TikTok</option>
          <option value="Direct">🏪 Direct / Kasir</option>
          <option value="Reseller">🤝 Reseller</option>
        </select>

        <!-- Status Filter Pills -->
        <div class="flex flex-wrap items-center gap-2 pb-1 md:pb-0 scrollbar-hide">
           <button 
              v-for="(label, status) in queues" 
              :key="status"
              @click="filterStatus = status"
              class="px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all focus:outline-none"
              :class="filterStatus === status ? 'bg-linear-to-r from-slate-800 to-slate-900 text-white shadow-xs' : 'bg-white/50 text-slate-600 hover:bg-white border border-slate-200/60 hover:shadow-soft'"
           >
              {{ label }}
           </button>
        </div>
      </div>
    </div>

    <p v-if="error" role="alert">{{ error }}</p>
    <div class="glass rounded-3xl overflow-hidden border border-white/60 shadow-soft">
      <!-- Loading State -->
      <div v-if="loading" class="p-24 flex flex-col items-center justify-center">
        <Loader2 class="w-10 h-10 text-rose-500 animate-spin mb-4" />
        <p class="text-slate-500 font-medium animate-pulse">Loading orders...</p>
      </div>

      <!-- Empty State -->
      <div v-else-if="orders.length === 0" class="p-24 text-center">
        <div class="w-20 h-20 bg-linear-to-br from-rose-50 to-pink-50 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-sm border border-rose-100/50">
          <ShoppingBag class="w-10 h-10 text-rose-300" />
        </div>
        <h3 class="text-xl font-heading font-bold text-slate-900">No orders found</h3>
        <p class="text-slate-500 mt-2 font-medium max-w-sm mx-auto">Try adjusting your filters or create a new order.</p>
      </div>

      <!-- Table View -->
      <div v-else class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-white/40 border-b border-slate-200/50">
              <th class="py-5 px-6 font-black text-slate-400 uppercase tracking-widest text-[10px]">Order ID</th>
              <th class="py-5 px-6 font-black text-slate-400 uppercase tracking-widest text-[10px]">Customer</th>
              <th class="py-5 px-6 font-black text-slate-400 uppercase tracking-widest text-[10px]">Channel</th>
              <th class="py-5 px-6 font-black text-slate-400 uppercase tracking-widest text-[10px]">Total Price</th>
              <th class="py-5 px-6 font-black text-slate-400 uppercase tracking-widest text-[10px]">Status</th>
              <th class="py-5 px-6 font-black text-slate-400 uppercase tracking-widest text-[10px]">Payment</th>
              <th class="py-5 px-6 font-black text-slate-400 uppercase tracking-widest text-[10px] text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 bg-white/20">
            <tr v-for="order in orders" :key="order.id" class="hover:bg-white/60 transition-colors group">
              <td class="py-4 px-6">
                 <span class="font-bold text-slate-900 group-hover:text-rose-600 transition-colors">{{ order.order_code }}</span>
                 <p class="text-[10px] font-bold tracking-wider text-slate-400 mt-1">{{ new Date(order.createdAt).toLocaleDateString('id-ID') }}</p>
              </td>
              <td class="py-4 px-6">
                <span class="font-medium text-slate-800 bg-white/60 px-3 py-1.5 rounded-lg border border-slate-200/50">
                  {{ order.customer_name || (order.customer ? order.customer.name : `Customer #${order.customer_id}`) }}
                </span>
                <p v-if="order.customer_phone" class="text-[10px] text-slate-400 font-medium mt-1 pl-1">{{ order.customer_phone }}</p>
              </td>
              <td class="py-4 px-6">
                <!-- Channel Badge (T13: Multi-Channel Order Tagging) -->
                <span :class="[
                  'px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border inline-flex items-center gap-1',
                  channelColors[order.channel || 'Direct'] || 'bg-slate-100 text-slate-600 border-slate-200'
                ]">
                  {{ channelIcons[order.channel || 'Direct'] || '' }} {{ order.channel || 'Direct' }}
                </span>
              </td>
              <td class="py-4 px-6 font-bold text-slate-900 text-base">
                Rp {{ Number(order.total_price || 0).toLocaleString('id-ID') }}
              </td>
              <td class="py-4 px-6">
                  <span :class="[
                      'px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest border',
                      statusColors[order.status] || 'bg-slate-100 text-slate-600 border-slate-200'
                  ]">
                      {{ (order.status || 'pending').replace('_', ' ') }}
                  </span>
              </td>
              <td class="py-4 px-6">
                 <div class="inline-flex items-center space-x-2 bg-white/50 px-3 py-1.5 rounded-lg border border-slate-200/50">
                    <div class="w-1.5 h-1.5 rounded-full" :class="order.payment_status === 'paid' ? 'bg-emerald-500' : 'bg-red-500 w-2 h-2'"></div>
                    <span class="text-[11px] font-black tracking-wider uppercase" :class="order.payment_status === 'paid' ? 'text-emerald-600' : 'text-red-500'">
                       {{ order.payment_status }}
                    </span>
                 </div>
              </td>
              <td class="py-4 px-6 text-right">
                <router-link :to="`/orders/${order.id}`" class="inline-flex items-center px-4 py-2 bg-white border border-slate-200/60 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-50 hover:text-rose-600 transition-all shadow-sm hover:shadow active:scale-95 group-hover:border-rose-200">
                  View <ChevronRight class="w-4 h-4 ml-1 text-slate-400 group-hover:text-rose-400" />
                </router-link>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    <nav class="flex gap-4 items-center justify-center">
      <button :disabled="loading || page === 1" class="disabled:opacity-50 p-3" @click="loadPage(page-1)">Sebelumnya</button>
      <span>{{ page }} / {{ Math.max(1, Math.ceil(totalOrders/20)) }} · {{ totalOrders }} pesanan</span>
      <button :disabled="loading || page*20 >= totalOrders" class="disabled:opacity-50 p-3" @click="loadPage(page+1)">Berikutnya</button>
    </nav>
  </div>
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
    pending: 'bg-amber-100 text-amber-700 border border-amber-200',
    confirmed: 'bg-blue-100 text-blue-700 border border-blue-200',
    in_production: 'bg-purple-100 text-purple-700 border border-purple-200',
    completed: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
    cancelled: 'bg-red-100 text-red-700 border border-red-200'
};

const channelColors: Record<string, string> = {
    Web: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    WhatsApp: 'bg-green-50 text-green-700 border-green-200',
    Shopee: 'bg-orange-50 text-orange-700 border-orange-200',
    TikTok: 'bg-purple-50 text-purple-700 border-purple-200',
    Direct: 'bg-slate-50 text-slate-700 border-slate-200',
    Reseller: 'bg-blue-50 text-blue-700 border-blue-200'
};

const channelIcons: Record<string, string> = {
    Web: '🌐',
    WhatsApp: '💬',
    Shopee: '🛒',
    TikTok: '🎵',
    Direct: '🏪',
    Reseller: '🤝'
};

const queues = {
  all: 'Semua', pending: 'Menunggu konfirmasi', partial: 'Perlu pelunasan', today: 'Kirim hari ini',
  expiring: 'Sisa ≤ 1 jam', confirmed: 'Terkonfirmasi', in_production: 'Dibuat', completed: 'Selesai', cancelled: 'Batal'
}
const page = ref(1)
function loadPage(n: number) {
  page.value = n
  fetchOrders(n, 20, { q: searchQuery.value.trim(), status: filterStatus.value, channel: filterChannel.value })
}
watch([searchQuery, filterStatus, filterChannel], (_, __, cleanup) => {
  const timer = setTimeout(() => loadPage(1), 250)
  cleanup(() => clearTimeout(timer))
})
</script>
