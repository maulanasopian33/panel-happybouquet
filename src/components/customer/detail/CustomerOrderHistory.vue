<script setup lang="ts">
import { Package, ChevronRight, ExternalLink } from 'lucide-vue-next';

defineProps<{
  orders: Array<{
    id: string;
    order_code: string;
    created_at: string;
    total_price: string;
    status: string;
    quantity: number;
  }>;
  loading?: boolean;
}>();

const formatRupiah = (value: string | number) => {
  return `Rp ${parseInt(String(value) || '0').toLocaleString()}`;
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'completed': return 'text-emerald-700 bg-emerald-50 border-emerald-100 ring-emerald-500/20';
    case 'confirmed': return 'text-blue-700 bg-blue-50 border-blue-100 ring-blue-500/20';
    case 'in_production': return 'text-purple-700 bg-purple-50 border-purple-100 ring-purple-500/20';
    case 'pending': return 'text-amber-700 bg-amber-50 border-amber-100 ring-amber-500/20';
    case 'cancelled': return 'text-red-700 bg-red-50 border-red-100 ring-red-500/20';
    default: return 'text-gray-700 bg-gray-50 border-gray-100 ring-gray-500/20';
  }
};
</script>

<template>
  <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
    <div class="px-6 py-5 border-b border-gray-50 flex items-center justify-between">
      <h3 class="text-lg font-bold text-gray-900">Order History</h3>
      <button class="text-sm font-medium text-rose-600 hover:text-rose-700 flex items-center">
         View All <ExternalLink class="w-3 h-3 ml-1" />
      </button>
    </div>

    <div v-if="loading" class="p-8 text-center text-gray-500">
       Memuat riwayat order...
    </div>

    <div v-else-if="orders.length > 0" class="divide-y divide-gray-50">
      <div v-for="order in orders" :key="order.id" class="p-5 hover:bg-gray-50/80 transition-all group cursor-pointer">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-4">
            <div class="h-12 w-12 bg-slate-50 rounded-xl flex items-center justify-center border border-slate-100 group-hover:bg-white group-hover:border-rose-100 group-hover:shadow-sm transition-all">
              <Package class="w-6 h-6 text-slate-400 group-hover:text-rose-500 transition-colors" />
            </div>
            <div>
              <div class="flex items-center gap-2 mb-1">
                 <p class="text-sm font-bold text-gray-900">{{ order.order_code }}</p>
                 <span class="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ring-1 ring-inset uppercase tracking-wide"
                  :class="getStatusColor(order.status)">
                  {{ order.status.replace('_', ' ') }}
                </span>
              </div>
              <p class="text-xs text-gray-500 font-medium">
                 <span class="text-gray-900">{{ order.quantity || 1 }} Items</span> • {{ new Date(order.created_at).toLocaleDateString('en-US', { dateStyle: 'medium' }) }}
              </p>
            </div>
          </div>

          <div class="flex items-center gap-4">
             <p class="text-sm font-bold text-gray-900">{{ formatRupiah(order.total_price) }}</p>
             <ChevronRight class="w-5 h-5 text-gray-300 group-hover:text-rose-500 transition-colors" />
          </div>
        </div>
      </div>
    </div>

    <div v-else class="p-8 text-center text-gray-500">
       No orders found.
    </div>
  </div>
</template>