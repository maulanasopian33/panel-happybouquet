<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useDarkMode } from '@/composables/useDarkMode';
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
    AlertTriangle,
    Eye
} from 'lucide-vue-next'

const { isDark } = useDarkMode();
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
      colorClass: 'text-emerald-600 bg-emerald-100 dark:text-emerald-400 dark:bg-emerald-900/30' 
    },
    { 
      name: 'Orders Today', 
      value: summary.value.total_orders_today?.toString() || '0', 
      change: 'Real-time', 
      changeType: 'increase', 
      icon: ShoppingBag, 
      colorClass: 'text-rose-600 bg-rose-100 dark:text-rose-400 dark:bg-rose-900/30' 
    },
    { 
      name: 'Total Revenue', 
      value: `Rp ${parseInt(summary.value.total_revenue || 0).toLocaleString()}`, 
      change: 'Gross', 
      changeType: 'increase', 
      icon: TrendingUp, 
      colorClass: 'text-blue-600 bg-blue-100 dark:text-blue-400 dark:bg-blue-900/30' 
    },
    { 
      name: 'Waitlist', 
      value: summary.value.pending_orders?.toString() || '0', 
      change: 'Pending', 
      changeType: 'decrease', 
      icon: Users, 
      colorClass: 'text-amber-600 bg-amber-100 dark:text-amber-400 dark:bg-amber-900/30' 
    },
  ];
});

const latestOrders = computed(() => {
    return orders.value.slice(0, 5);
});

const statusColors: Record<string, string> = {
    'completed': 'badge-success',
    'confirmed': 'badge-info',
    'in_production': 'badge bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-400 dark:border-purple-800',
    'pending': 'badge-warning',
    'cancelled': 'badge-danger',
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

// Watch for dark mode changes to update chart
const chartOptions = computed(() => {
  const dates = profitOrders.value.map((o: any) => {
    const d = new Date(o.created_at);
    return `${d.getDate()}/${d.getMonth() + 1}`;
  });
  
  const isDarkMode = isDark.value;
  const gridColor = isDarkMode ? 'rgba(255,255,255,0.04)' : '#f1f5f9';
  const textColor = isDarkMode ? '#94a3b8' : '#94a3b8';
  const themeMode = isDarkMode ? 'dark' as const : 'light' as const;
  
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
      labels: { style: { colors: textColor } }
    },
    yaxis: {
      labels: { style: { colors: textColor }, formatter: (value: number) => `Rp ${value.toLocaleString()}` }
    },
    grid: { borderColor: gridColor, strokeDashArray: 4 },
    theme: { mode: themeMode }
  };
});

const chartSeries = computed(() => {
  const values = [...profitOrders.value].map((o: any) => parseInt(o.net_profit) || 0).reverse();
  return [{ name: 'Revenue', data: values }];
});

// Force chart re-render on theme change
watch(isDark, () => {
  // The computed will automatically update
}, { deep: true });

onMounted(async () => {
    fetchMaterials();
    fetchFundsSummary();
    fetchOrders();
    fetchOrdersProfitList(1, 12, false);
});
</script>

<template>
  <div class="space-y-6 animate-fade-in pb-10">
    <!-- Header -->
    <PageHeader 
        title="Dashboard" 
        subtitle="Overview of your store's performance."
        :breadcrumbs="[{ name: 'Dashboard', path: '/' }]"
    >
        <template #actions>
            <button class="btn btn-secondary">Export Report</button>
            <button @click="$router.push('/orders/create')" class="btn-primary">
                <Plus class="w-4 h-4 mr-2" />
                New Order
            </button>
        </template>
    </PageHeader>

    <!-- Low Stock Alert -->
    <div v-if="lowStockMaterials.length > 0" class="card border-amber-200/60 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-900/20 animate-scale-in">
      <div class="card-body flex items-start gap-4">
        <div class="bg-amber-100/80 dark:bg-amber-900/30 p-2.5 rounded-xl">
           <AlertTriangle class="w-6 h-6 text-amber-600 dark:text-amber-400" />
        </div>
        <div class="flex-1">
            <h3 class="text-sm font-bold text-amber-900 dark:text-amber-200">Inventory Warning!</h3>
            <p class="text-sm text-amber-700 dark:text-amber-300 mt-1 leading-relaxed">
                You have <span class="font-bold bg-amber-200/50 dark:bg-amber-800/50 px-1.5 py-0.5 rounded-md">{{ lowStockMaterials.length }}</span> items running low on stock: 
                <span class="font-medium italic text-amber-800 dark:text-amber-200">{{ lowStockMaterials.map((m: any) => m.name).join(', ') }}</span>.
            </p>
        </div>
        <button @click="$router.push('/inventory')" class="btn btn-sm text-amber-700 dark:text-amber-300 bg-amber-100/50 dark:bg-amber-900/30 hover:bg-amber-200/50 dark:hover:bg-amber-800/50">
            Manage Stock →
        </button>
      </div>
    </div>

    <!-- Stats Grid -->
    <div class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
      <div v-for="stat in stats" :key="stat.name" class="card relative overflow-hidden hover:-translate-y-1 hover:shadow-elevated dark:hover:shadow-elevated-dark transition-all duration-400 group">
        <div class="absolute inset-0 bg-linear-to-br from-white/40 to-transparent pointer-events-none dark:from-primary-500/5"></div>
        <div class="p-6 relative z-10">
            <div class="flex items-center justify-between mb-5">
                <div :class="`p-3.5 rounded-2xl ${stat.colorClass} group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300 shadow-sm`">
                    <component :is="stat.icon" class="h-6 w-6" />
                </div>
                 <div :class="`flex items-center text-xs font-bold px-2.5 py-1.5 rounded-xl ${stat.changeType === 'increase' ? 'badge-success' : 'badge-danger'}`">
                      <component :is="stat.changeType === 'increase' ? ArrowUp : ArrowDown" class="h-3.5 w-3.5 mr-1" />
                      {{ stat.change }}
                  </div>
            </div>
            <div>
                 <dt class="text-sm font-bold text-slate-500 dark:text-slate-400 truncate mb-1.5 uppercase tracking-wider">
                    {{ stat.name }}
                </dt>
                <dd class="text-3xl font-heading font-bold text-slate-900 dark:text-white tracking-tight">
                    {{ stat.value }}
                </dd>
            </div>
        </div>
      </div>
    </div>
    
    <!-- Revenue Chart -->
    <div class="card">
        <div class="card-header flex items-center justify-between">
            <h3 class="text-xl font-heading font-bold text-slate-900 dark:text-white">Revenue Trend</h3>
            <select class="select w-auto min-w-[160px]">
                <option>Last 7 Days</option>
                <option>This Month</option>
                <option>This Year</option>
            </select>
        </div>
        <div class="card-body">
            <div class="h-[300px]">
                <VueApexCharts type="area" height="100%" :options="chartOptions" :series="chartSeries" />
            </div>
        </div>
    </div>

    <!-- Recent Orders & Top Products Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Recent Orders (Spans 2 columns) -->
        <div class="card lg:col-span-2 flex flex-col overflow-hidden">
             <div class="card-header flex items-center justify-between">
                <div>
                    <h3 class="text-xl font-heading font-bold text-slate-900 dark:text-white">Recent Orders</h3>
                    <p class="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Latest transactions from your store.</p>
                </div>
                 <button class="btn btn-secondary btn-sm">View All</button>
             </div>
             <div class="table-container flex-1">
                 <table class="table">
                    <thead>
                        <tr>
                            <th scope="col">Order</th>
                            <th scope="col">Customer</th>
                            <th scope="col">Status</th>
                            <th scope="col">Amount</th>
                            <th scope="col" class="text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100/50 dark:divide-white/[0.04]">
                        <tr v-for="order in latestOrders" :key="order.id" @click="$router.push(`/orders/${order.id}`)" class="hover:bg-white/60 dark:hover:bg-white/[0.02] transition-colors group cursor-pointer">
                            <td class="px-4 py-3 whitespace-nowrap">
                                <div class="font-bold text-slate-900 dark:text-white">{{ order.order_code }}</div>
                                <div class="text-xs text-slate-400 dark:text-slate-500 font-medium">ID: {{ order.id }}</div>
                            </td>
                            <td class="px-4 py-3 whitespace-nowrap">
                                <div class="flex items-center">
                                    <div class="h-9 w-9 rounded-xl bg-slate-100 dark:bg-surface-800 flex items-center justify-center text-sm font-black text-slate-500 dark:text-slate-400 mr-3 shadow-inner">
                                        C
                                    </div>
                                    <div class="text-sm font-bold text-slate-700 dark:text-slate-300">Customer #{{ order.customer_id }}</div>
                                </div>
                            </td>
                            <td class="px-4 py-3 whitespace-nowrap">
                                <span :class="statusColors[order.status] || 'badge-neutral'">
                                    {{ order.status.replace('_', ' ') }}
                                </span>
                            </td>
                            <td class="px-4 py-3 whitespace-nowrap text-sm font-black text-slate-900 dark:text-white">Rp {{ parseInt(order.total_price).toLocaleString() }}</td>
                            <td class="px-4 py-3 whitespace-nowrap text-right">
                                <button class="p-2 text-slate-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 dark:text-slate-400 dark:hover:text-primary-400 rounded-xl transition-colors" aria-label="More actions">
                                    <MoreHorizontal class="w-5 h-5" />
                                </button>
                            </td>
                        </tr>
                    </tbody>
                 </table>
             </div>
        </div>

        <!-- Top Products -->
        <div class="card flex flex-col overflow-hidden">
            <div class="card-header">
                 <h3 class="text-xl font-heading font-bold text-slate-900 dark:text-white">Top Sales</h3>
                 <p class="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Best performing this month.</p>
            </div>
            <div class="card-body flex-1">
                <ul class="space-y-6">
                    <li v-for="product in topProducts" :key="product.name" class="flex items-center group cursor-pointer">
                        <div class="flex-shrink-0 relative">
                            <div class="h-16 w-16 rounded-2xl bg-linear-to-br from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 flex items-center justify-center text-3xl shadow-sm border border-rose-100/50 dark:border-rose-900/20 group-hover:scale-110 group-hover:-rotate-3 transition-transform duration-300">💐</div>
                            <div class="absolute -top-2 -right-2 bg-emerald-500 text-white text-[10px] font-black px-2 py-0.5 rounded-lg shadow-sm">
                                {{ product.trend }}
                            </div>
                        </div>
                        <div class="ml-4 flex-1 min-w-0">
                            <p class="text-sm font-bold text-slate-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors truncate">{{ product.name }}</p>
                            <p class="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">{{ product.sales }} Sales</p>
                        </div>
                        <div class="text-sm font-black text-slate-900 dark:text-white">{{ product.revenue }}</div>
                    </li>
                </ul>
                <div class="mt-8">
                     <button class="w-full btn-primary py-3.5">
                        <Plus class="h-5 w-5 mr-2" />
                        <span>Add New Product</span>
                     </button>
                </div>
            </div>
        </div>
    </div>
  </div>
</template>