<script setup lang="ts">
import { 
    TrendingUp, 
    Users, 
    ShoppingBag, 
    DollarSign,
    ArrowUp,
    ArrowDown,
    Plus,
    MoreHorizontal
} from 'lucide-vue-next'

const stats = [
  { name: 'Total Revenue', value: 'Rp 45.2 jt', change: '12%', changeType: 'increase', icon: DollarSign, colorClass: 'text-emerald-600 bg-emerald-100' },
  { name: 'Total Orders', value: '1,245', change: '5.4%', changeType: 'increase', icon: ShoppingBag, colorClass: 'text-blue-600 bg-blue-100' },
  { name: 'Active Customers', value: '890', change: '2.3%', changeType: 'decrease', icon: Users, colorClass: 'text-rose-600 bg-rose-100' },
  { name: 'Conversion Rate', value: '3.2%', change: '4.1%', changeType: 'increase', icon: TrendingUp, colorClass: 'text-purple-600 bg-purple-100' },
]

const recentOrders = [
    { id: 'ORD-001', customer: 'Budi Santoso', status: 'Completed', total: 'Rp 450.000', date: 'Oct 24, 2025', items: 2 },
    { id: 'ORD-002', customer: 'Siti Aminah', status: 'Processing', total: 'Rp 1.250.000', date: 'Oct 24, 2025', items: 5 },
    { id: 'ORD-003', customer: 'Ahmad Rizky', status: 'Pending', total: 'Rp 320.000', date: 'Oct 23, 2025', items: 1 },
    { id: 'ORD-004', customer: 'Dewi Lestari', status: 'Cancelled', total: 'Rp 150.000', date: 'Oct 23, 2025', items: 1 },
    { id: 'ORD-005', customer: 'Rina Wati', status: 'Completed', total: 'Rp 890.000', date: 'Oct 22, 2025', items: 3 },
]

const statusColors: any = {
    'Completed': 'text-emerald-700 bg-emerald-50 border-emerald-200',
    'Processing': 'text-blue-700 bg-blue-50 border-blue-200',
    'Pending': 'text-amber-700 bg-amber-50 border-amber-200',
    'Cancelled': 'text-rose-700 bg-rose-50 border-rose-200',
}

const topProducts = [
    { id: 1, name: 'Rose Deluxe Bouquet', sales: 124, revenue: 'Rp 12.4 jt', trend: '+12%' },
    { id: 2, name: 'Sunflower Sunshine', sales: 98, revenue: 'Rp 8.2 jt', trend: '+5%' },
    { id: 3, name: 'Tulip Paradise', sales: 85, revenue: 'Rp 7.5 jt', trend: '+8%' },
]
</script>

<template>
  <div class="space-y-8 animate-fade-in">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
            <h1 class="text-3xl font-bold text-gray-900 tracking-tight">Dashboard</h1>
            <p class="text-gray-500 mt-1">Overview of your store's performance.</p>
        </div>
        <div class="flex gap-2">
            <button class="bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-rose-500/20 shadow-sm transition-all">
                Export Report
            </button>
            <button class="bg-rose-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-500 shadow-sm shadow-rose-200 transition-all flex items-center">
                <Plus class="w-4 h-4 mr-2" />
                New Order
            </button>
        </div>
    </div>

    <!-- Stats Grid -->
    <div class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      <div v-for="stat in stats" :key="stat.name" class="bg-white overflow-hidden shadow-sm rounded-2xl hover:shadow-md transition-all duration-300 border border-gray-100 group">
        <div class="p-6">
            <div class="flex items-center justify-between mb-4">
                <div :class="`p-3 rounded-xl ${stat.colorClass} group-hover:scale-110 transition-transform`">
                    <component :is="stat.icon" class="h-6 w-6" />
                </div>
                 <div :class="`flex items-center text-xs font-bold px-2 py-1 rounded-full ${stat.changeType === 'increase' ? 'text-emerald-700 bg-emerald-50' : 'text-rose-700 bg-rose-50'}`">
                     <component :is="stat.changeType === 'increase' ? ArrowUp : ArrowDown" class="h-3 w-3 mr-1" />
                     {{ stat.change }}
                 </div>
            </div>
            <div>
                 <dt class="text-sm font-medium text-gray-500 truncate mb-1">
                    {{ stat.name }}
                </dt>
                <dd class="text-3xl font-bold text-gray-900 tracking-tight">
                    {{ stat.value }}
                </dd>
            </div>
        </div>
      </div>
    </div>

    <!-- Recent Orders & Top Products Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <!-- Recent Orders (Spans 2 columns) -->
        <div class="bg-white rounded-2xl shadow-sm border border-gray-100 lg:col-span-2 flex flex-col overflow-hidden">
             <div class="px-6 py-6 border-b border-gray-50 flex items-center justify-between bg-gray-50/30">
                <div>
                    <h3 class="text-lg font-bold text-gray-900">Recent Orders</h3>
                    <p class="text-xs text-gray-500">Latest transactions from your store.</p>
                </div>
                 <button class="text-sm text-rose-600 hover:text-rose-700 font-semibold hover:underline">View All</button>
             </div>
             <div class="overflow-x-auto flex-1">
                 <table class="min-w-full divide-y divide-gray-50">
                    <thead class="bg-gray-50/50">
                        <tr>
                            <th scope="col" class="px-6 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Order</th>
                            <th scope="col" class="px-6 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Customer</th>
                            <th scope="col" class="px-6 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                            <th scope="col" class="px-6 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Amount</th>
                            <th scope="col" class="relative px-6 py-3">
                                <span class="sr-only">Actions</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody class="bg-white divide-y divide-gray-50">
                        <tr v-for="order in recentOrders" :key="order.id" class="hover:bg-gray-50/80 transition-colors group cursor-pointer">
                            <td class="px-6 py-4 whitespace-nowrap">
                                <div class="font-medium text-gray-900">{{ order.id }}</div>
                                <div class="text-xs text-gray-400">{{ order.items }} items</div>
                            </td>
                            <td class="px-6 py-4 whitespace-nowrap">
                                <div class="flex items-center">
                                    <div class="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-500 mr-3">
                                        {{ order.customer.charAt(0) }}
                                    </div>
                                    <div class="text-sm font-medium text-gray-700">{{ order.customer }}</div>
                                </div>
                            </td>
                            <td class="px-6 py-4 whitespace-nowrap">
                                <span :class="`px-2.5 py-0.5 inline-flex text-xs font-bold rounded-md border ${statusColors[order.status]}`">
                                    {{ order.status }}
                                </span>
                            </td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">{{ order.total }}</td>
                            <td class="px-6 py-4 whitespace-nowrap text-right text-gray-400">
                                <button class="hover:text-gray-600 p-1 rounded-md hover:bg-gray-100 transition-colors">
                                    <MoreHorizontal class="w-4 h-4" />
                                </button>
                            </td>
                        </tr>
                    </tbody>
                 </table>
             </div>
        </div>

        <!-- Top Products -->
        <div class="bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col overflow-hidden">
            <div class="px-6 py-6 border-b border-gray-50 bg-gray-50/30">
                 <h3 class="text-lg font-bold text-gray-900">Top Monthly Sales</h3>
                 <p class="text-xs text-gray-500">Best performing products this month.</p>
            </div>
            <div class="p-6">
                <ul class="space-y-6">
                    <li v-for="product in topProducts" :key="product.id" class="flex items-center group cursor-pointer">
                        <div class="flex-shrink-0 relative">
                            <div class="h-14 w-14 rounded-xl bg-rose-50 flex items-center justify-center text-2xl shadow-sm border border-rose-100 group-hover:scale-105 transition-transform">💐</div>
                            <div class="absolute -top-2 -right-2 bg-emerald-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full shadow-sm">
                                {{ product.trend }}
                            </div>
                        </div>
                        <div class="ml-4 flex-1">
                            <p class="text-sm font-bold text-gray-900 group-hover:text-rose-600 transition-colors">{{ product.name }}</p>
                            <p class="text-xs text-gray-500">{{ product.sales }} Sales</p>
                        </div>
                        <div class="text-sm font-bold text-gray-900">{{ product.revenue }}</div>
                    </li>
                </ul>
                <div class="mt-8">
                     <button class="w-full bg-slate-900 hover:bg-slate-800 text-white font-medium py-3 px-4 rounded-xl transition-all shadow-lg shadow-slate-900/10 hover:shadow-slate-900/20 flex items-center justify-center space-x-2 transform active:scale-[0.98]">
                        <Plus class="h-4 w-4" />
                        <span>Add New Product</span>
                     </button>
                </div>
            </div>
        </div>
    </div>
  </div>
</template>
