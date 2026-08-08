<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useFinance } from '@/composables/useFinance';
import { useOrder } from '@/composables/useOrder';
import { useInventory } from '@/composables/useInventory';
import PageHeader from '@/components/PageHeader.vue';
import VueApexCharts from 'vue3-apexcharts';
import { 
    TrendingUp, 
    Users, 
    ShoppingBag, 
    DollarSign,
    ArrowUp,
    ArrowDown,
    Plus,
    MoreHorizontal,
    AlertTriangle
} from 'lucide-vue-next'
const { summary, fetchFundsSummary, loading: financeLoading, profitOrders, totalProfitOrders, fetchOrdersProfitList } = useFinance();
const { orders, fetchOrders, loading: ordersLoading } = useOrder();
const { lowStockMaterials, fetchMaterials } = useInventory();

const stats = computed(() => {
  if (!summary.value) return [];
  return [
    { 
      name: 'Net Profit (Global)', 
      value: `Rp ${parseInt(summary.value.net_profit || 0).toLocaleString()}`, 
      change: 'Calculated', 
      changeType: 'increase', 
      icon: DollarSign, 
      colorClass: 'text-emerald-600 bg-emerald-100' 
    },
    { 
      name: 'Orders Today', 
      value: summary.value.total_orders_today?.toString() || '0', 
      change: 'Real-time', 
      changeType: 'increase', 
      icon: ShoppingBag, 
      colorClass: 'text-rose-600 bg-rose-100' 
    },
    { 
      name: 'Total Revenue', 
      value: `Rp ${parseInt(summary.value.total_revenue || 0).toLocaleString()}`, 
      change: 'Gross', 
      changeType: 'increase', 
      icon: TrendingUp, 
      colorClass: 'text-blue-600 bg-blue-100' 
    },
    { 
      name: 'Waitlist', 
      value: summary.value.pending_orders?.toString() || '0', 
      change: 'Pending', 
      changeType: 'decrease', 
      icon: Users, 
      colorClass: 'text-amber-600 bg-amber-100' 
    },
  ];
});

const latestOrders = computed(() => {
    return orders.value.slice(0, 5);
});

const statusColors: any = {
    'completed': 'text-emerald-700 bg-emerald-50 border-emerald-200',
    'confirmed': 'text-blue-700 bg-blue-50 border-blue-200',
    'in_production': 'text-purple-700 bg-purple-50 border-purple-200',
    'pending': 'text-amber-700 bg-amber-50 border-amber-200',
    'cancelled': 'text-rose-700 bg-rose-50 border-rose-200',
}

const topProducts = computed(() => {
  const grouped = new Map<string, { name: string; sales: number; revenue: number; trend: string }>();

  for (const order of profitOrders.value) {
    const name = order.product_name || `Order ${order.order_code}`;
    const entry = grouped.get(name) || { name, sales: 0, revenue: 0, trend: '' };
    entry.sales += 1;
    entry.revenue += parseInt(order.total_price) || 0;
    grouped.set(name, entry);
  }

  const sorted = Array.from(grouped.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 3);
  const maxRevenue = sorted[0]?.revenue || 0;

  return sorted.map((p) => ({
    ...p,
    revenue: `Rp ${p.revenue.toLocaleString()}`,
    trend: maxRevenue > 0 && p.revenue > 0 ? `+${Math.round((p.revenue / maxRevenue) * 100)}%` : '-',
  }));
})

const chartOptions = computed(() => {
  const dates = profitOrders.value.map((o: any) => {
    const d = new Date(o.created_at);
    return `${d.getDate()}/${d.getMonth() + 1}`;
  });
  return {
    chart: {
      type: 'area' as const,
      fontFamily: 'Inter, sans-serif',
      toolbar: { show: false },
      zoom: { enabled: false }
    },
    colors: ['#f43f5e'],
    fill: {
      type: 'gradient',
      gradient: {
        shadeIntensity: 1,
        opacityFrom: 0.4,
        opacityTo: 0.05,
        stops: [0, 100]
      }
    },
    dataLabels: { enabled: false },
    stroke: { curve: 'smooth' as const, width: 3 },
    xaxis: {
      categories: dates,
      axisBorder: { show: false },
      axisTicks: { show: false },
      labels: { style: { colors: '#94a3b8' } }
    },
    yaxis: {
      labels: { style: { colors: '#94a3b8' }, formatter: (value: number) => `Rp ${value.toLocaleString()}` }
    },
    grid: { borderColor: '#f1f5f9', strokeDashArray: 4 },
    theme: { mode: 'light' as const }
  };
});

const chartSeries = computed(() => {
  const values = [...profitOrders.value].map((o: any) => parseInt(o.net_profit) || 0).reverse();
  return [{ name: 'Revenue', data: values }];
});

onMounted(async () => {
    fetchMaterials();
    fetchFundsSummary();
    fetchOrders();
    fetchOrdersProfitList(1, 12, false);
});
</script>

<template>
  <div class="space-y-8 animate-fade-in pb-10">
    <!-- Header -->
    <PageHeader 
        title="Dashboard" 
        subtitle="Overview of your store's performance."
        :breadcrumbs="[{ name: 'Dashboard', path: '/' }]"
    >
        <template #actions>
            <button class="bg-white/80 backdrop-blur-md border border-slate-200/60 text-slate-700 px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-white hover:shadow-soft focus:outline-none transition-all active:scale-95">
                Export Report
            </button>
            <button @click="$router.push('/orders/create')" class="bg-linear-to-r from-rose-500 to-rose-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:shadow-glow-rose focus:outline-none transition-all flex items-center active:scale-95 border border-rose-400/30">
                <Plus class="w-4 h-4 mr-2" />
                New Order
            </button>
        </template>
    </PageHeader>

    <!-- Low Stock Alert -->
    <div v-if="lowStockMaterials.length > 0" class="bg-linear-to-r from-amber-50 to-orange-50/50 border border-amber-200/60 rounded-2xl p-5 flex items-start gap-4 shadow-soft animate-scale-in">
        <div class="bg-amber-100/80 p-2.5 rounded-xl shadow-sm">
           <AlertTriangle class="w-6 h-6 text-amber-600" />
        </div>
        <div class="flex-1">
            <h3 class="text-sm font-bold text-amber-900">Inventory Warning!</h3>
            <p class="text-sm text-amber-700 mt-1 leading-relaxed">
                You have <span class="font-bold bg-amber-200/50 px-1.5 py-0.5 rounded-md">{{ lowStockMaterials.length }}</span> items running low on stock: 
                <span class="font-medium italic text-amber-800">{{ lowStockMaterials.map((m: any) => m.name).join(', ') }}</span>.
            </p>
        </div>
        <button @click="$router.push('/inventory')" class="text-sm font-bold text-amber-700 hover:text-amber-900 bg-amber-100/50 hover:bg-amber-200/50 px-3 py-1.5 rounded-lg transition-colors">
            Manage Stock &rarr;
        </button>
    </div>

    <!-- Stats Grid -->
    <div class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
      <div v-for="stat in stats" :key="stat.name" class="glass overflow-hidden rounded-3xl hover:-translate-y-1 hover:shadow-lg transition-all duration-400 group relative">
        <div class="absolute inset-0 bg-linear-to-br from-white/40 to-transparent pointer-events-none"></div>
        <div class="p-6 relative z-10">
            <div class="flex items-center justify-between mb-5">
                <div :class="`p-3.5 rounded-2xl ${stat.colorClass} group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300 shadow-sm`">
                    <component :is="stat.icon" class="h-6 w-6" />
                </div>
                 <div :class="`flex items-center text-xs font-bold px-2.5 py-1.5 rounded-xl ${stat.changeType === 'increase' ? 'text-emerald-700 bg-emerald-100/50 border border-emerald-200/50' : 'text-rose-700 bg-rose-100/50 border border-rose-200/50'}`">
                     <component :is="stat.changeType === 'increase' ? ArrowUp : ArrowDown" class="h-3.5 w-3.5 mr-1" />
                     {{ stat.change }}
                 </div>
            </div>
            <div>
                 <dt class="text-sm font-bold text-slate-500 truncate mb-1.5 uppercase tracking-wider">
                    {{ stat.name }}
                </dt>
                <dd class="text-3xl font-heading font-bold text-slate-900 tracking-tight">
                    {{ stat.value }}
                </dd>
            </div>
        </div>
      </div>
    </div>
    
    <!-- Revenue Chart -->
    <div class="glass rounded-3xl p-6">
        <div class="flex items-center justify-between mb-4">
            <h3 class="text-xl font-heading font-bold text-slate-900">Revenue Trend</h3>
            <select class="bg-slate-50 border border-slate-200 text-slate-700 text-sm font-bold rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-rose-500/20">
                <option>Last 7 Days</option>
                <option>This Month</option>
                <option>This Year</option>
            </select>
        </div>
        <div class="h-[300px]">
            <VueApexCharts type="area" height="100%" :options="chartOptions" :series="chartSeries" />
        </div>
    </div>

    <!-- Recent Orders & Top Products Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <!-- Recent Orders (Spans 2 columns) -->
        <div class="glass rounded-3xl lg:col-span-2 flex flex-col overflow-hidden">
             <div class="px-8 py-6 border-b border-white/40 flex items-center justify-between bg-slate-50/30">
                <div>
                    <h3 class="text-xl font-heading font-bold text-slate-900">Recent Orders</h3>
                    <p class="text-sm text-slate-500 mt-0.5">Latest transactions from your store.</p>
                </div>
                 <button class="text-sm text-rose-600 hover:text-rose-700 font-bold bg-rose-50 hover:bg-rose-100 px-4 py-2 rounded-xl transition-colors">View All</button>
             </div>
             <div class="overflow-x-auto flex-1 p-2">
                 <table class="min-w-full divide-y divide-slate-100/50">
                    <thead>
                        <tr>
                            <th scope="col" class="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-widest">Order</th>
                            <th scope="col" class="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-widest">Customer</th>
                            <th scope="col" class="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-widest">Status</th>
                            <th scope="col" class="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-widest">Amount</th>
                            <th scope="col" class="relative px-6 py-4">
                                <span class="sr-only">Actions</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100/50">
                        <tr v-for="order in latestOrders" :key="order.id" @click="$router.push(`/orders/${order.id}`)" class="hover:bg-white/60 transition-colors group cursor-pointer rounded-2xl">
                            <td class="px-6 py-4 whitespace-nowrap rounded-l-2xl">
                                <div class="font-bold text-slate-900">{{ order.order_code }}</div>
                                <div class="text-xs text-slate-400 font-medium">ID: {{ order.id }}</div>
                            </td>
                            <td class="px-6 py-4 whitespace-nowrap">
                                <div class="flex items-center">
                                    <div class="h-9 w-9 rounded-xl bg-linear-to-br from-slate-100 to-slate-200 flex items-center justify-center text-sm font-black text-slate-500 mr-3 shadow-inner">
                                        C
                                    </div>
                                    <div class="text-sm font-bold text-slate-700">Customer #{{ order.customer_id }}</div>
                                </div>
                            </td>
                            <td class="px-6 py-4 whitespace-nowrap">
                                <span :class="`px-3 py-1 inline-flex text-xs font-bold rounded-xl border capitalize ${statusColors[order.status]}`">
                                    {{ order.status.replace('_', ' ') }}
                                </span>
                            </td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm font-black text-slate-900">Rp {{ parseInt(order.total_price).toLocaleString() }}</td>
                            <td class="px-6 py-4 whitespace-nowrap text-right text-slate-400 rounded-r-2xl">
                                <button class="hover:text-rose-600 p-2 rounded-xl hover:bg-rose-50 transition-colors">
                                    <MoreHorizontal class="w-5 h-5" />
                                </button>
                            </td>
                        </tr>
                    </tbody>
                 </table>
             </div>
        </div>

        <!-- Top Products -->
        <div class="glass rounded-3xl flex flex-col overflow-hidden">
            <div class="px-8 py-6 border-b border-white/40 bg-slate-50/30">
                 <h3 class="text-xl font-heading font-bold text-slate-900">Top Sales</h3>
                 <p class="text-sm text-slate-500 mt-0.5">Best performing this month.</p>
            </div>
            <div class="p-8">
                <ul class="space-y-7">
                    <li v-for="product in topProducts" :key="product.name" class="flex items-center group cursor-pointer">
                        <div class="flex-shrink-0 relative">
                            <div class="h-16 w-16 rounded-2xl bg-linear-to-br from-rose-50 to-pink-50 flex items-center justify-center text-3xl shadow-sm border border-rose-100/50 group-hover:scale-110 group-hover:-rotate-3 transition-transform duration-300">💐</div>
                            <div class="absolute -top-2 -right-2 bg-emerald-500 text-white text-[10px] font-black px-2 py-0.5 rounded-lg shadow-sm">
                                {{ product.trend }}
                            </div>
                        </div>
                        <div class="ml-5 flex-1">
                            <p class="text-sm font-bold text-slate-900 group-hover:text-rose-600 transition-colors">{{ product.name }}</p>
                            <p class="text-xs font-medium text-slate-500 mt-0.5">{{ product.sales }} Sales</p>
                        </div>
                        <div class="text-sm font-black text-slate-900">{{ product.revenue }}</div>
                    </li>
                </ul>
                <div class="mt-10">
                     <button class="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3.5 px-4 rounded-2xl transition-all shadow-xl shadow-slate-900/20 flex items-center justify-center space-x-2 active:scale-95">
                        <Plus class="h-5 w-5" />
                        <span>Add New Product</span>
                     </button>
                </div>
            </div>
        </div>
    </div>
  </div>
</template>
