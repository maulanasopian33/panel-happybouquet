<template>
  <div class="space-y-6 animate-fade-in">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">Financial Dashboard</h1>
        <p class="text-sm text-gray-500 mt-1">Overview of your business funds, profit, and financial transactions.</p>
      </div>
      <div class="flex items-center space-x-3">
        <button @click="generatePDF" class="flex items-center space-x-2 bg-rose-600 text-white px-4 py-2 rounded-lg hover:bg-rose-700 transition-colors shadow-sm font-medium">
          <Download class="w-4 h-4" />
          <span>Export PDF</span>
        </button>
        <button @click="$router.push('/financial/ledger')" class="flex items-center space-x-2 bg-slate-900 text-white px-4 py-2 rounded-lg hover:bg-slate-800 transition-colors shadow-sm font-medium">
          <BookOpen class="w-4 h-4" />
          <span>General Ledger</span>
        </button>
        <button @click="refreshData" class="flex items-center space-x-2 bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors shadow-sm">
          <RefreshCw class="w-4 h-4" :class="{ 'animate-spin': loading }" />
          <span>Refresh</span>
        </button>
      </div>
    </div>

    <!-- Summary Metrics -->
    <div v-if="summary" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <div v-for="(val, key) in summaryMetrics" :key="key" class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center space-x-4 hover:shadow-md transition-shadow">
        <div :class="`p-4 rounded-xl ${val?.color || ''} bg-opacity-10 text-${(val?.color || '').replace('bg-', '')}`">
          <component :is="val?.icon" class="w-6 h-6" />
        </div>
        <div>
          <p class="text-sm font-medium text-gray-500">{{ val?.label }}</p>
          <div class="flex items-baseline space-x-2">
            <h3 class="text-2xl font-bold text-gray-900">Rp {{ val?.value?.toLocaleString() }}</h3>
          </div>
        </div>
      </div>
    </div>

    <!-- Balance Sheet (Neraca) Section -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
      <div v-if="balanceSheet" class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div class="p-6 border-b border-gray-50 flex items-center justify-between">
            <h2 class="text-lg font-bold text-gray-900 flex items-center">
                <LayoutList class="w-5 h-5 mr-2 text-rose-500" /> Balance Sheet (Neraca)
            </h2>
            <span class="text-xs font-bold text-gray-400 bg-gray-100 px-2 py-1 rounded">As of {{ new Date(balanceSheet.date).toLocaleDateString() }}</span>
        </div>
        <div class="p-6 space-y-4">
            <!-- Assets -->
            <div class="space-y-2">
                <p class="text-xs font-black text-gray-400 uppercase tracking-widest px-2">ASSETS</p>
                <div v-for="item in balanceSheet.assets.details" :key="item.name" class="flex justify-between items-center p-2 hover:bg-gray-50 rounded-lg">
                    <span class="text-sm text-gray-600">{{ item.name }}</span>
                    <span class="text-sm font-bold text-gray-900">Rp {{ item.balance.toLocaleString() }}</span>
                </div>
                <div class="flex justify-between items-center p-3 bg-slate-50 rounded-xl border-t border-slate-100 mt-2">
                    <span class="text-sm font-bold text-slate-700 uppercase">Total Assets</span>
                    <span class="text-lg font-black text-slate-900">Rp {{ balanceSheet.assets.total.toLocaleString() }}</span>
                </div>
            </div>

            <div class="h-px bg-gray-100 my-4"></div>

            <!-- Liabilities & Equity -->
            <div class="space-y-2">
                <p class="text-xs font-black text-gray-400 uppercase tracking-widest px-2">LIABILITIES & EQUITY</p>
                <div class="flex justify-between items-center p-2">
                    <span class="text-sm text-gray-600">{{ balanceSheet.liabilities.description }}</span>
                    <span class="text-sm font-bold text-rose-600">Rp {{ balanceSheet.liabilities.total.toLocaleString() }}</span>
                </div>
                <div class="flex justify-between items-center p-2">
                    <span class="text-sm text-gray-600">Business Equity (Capital + Net Profit)</span>
                    <span class="text-sm font-bold text-gray-900">Rp {{ balanceSheet.equity.total.toLocaleString() }}</span>
                </div>
                <div class="flex justify-between items-center p-3 bg-slate-50 rounded-xl border-t border-slate-100 mt-2">
                    <span class="text-sm font-bold text-slate-700 uppercase">Total Liabilities + Equity</span>
                    <span class="text-lg font-black text-slate-900">Rp {{ (balanceSheet.liabilities.total + balanceSheet.equity.total).toLocaleString() }}</span>
                </div>
            </div>
        </div>
      </div>

      <!-- Profit Trend Chart (Moved inside grid) -->
      <div class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <h2 class="text-lg font-bold text-gray-900 mb-6 flex items-center">
          <TrendingUp class="w-5 h-5 mr-2 text-rose-500" /> Net Profit Trend
        </h2>
        <div v-if="ordersProfitLoading" class="h-64 flex items-center justify-center">
          <RefreshCw class="w-8 h-8 text-rose-500 animate-spin" />
        </div>
        <div v-else-if="profitOrders.length > 0">
          <apexchart type="area" height="350" :options="chartOptions" :series="chartSeries"></apexchart>
        </div>
        <div v-else class="h-64 flex items-center justify-center text-gray-500 border border-dashed border-gray-200 rounded-xl bg-gray-50/50">
          No profit data available to display trend.
        </div>
      </div>
    </div>
    <!-- Orders Profit Report -->
    <div class="mt-8">
      <h2 class="text-lg font-bold text-gray-900 mb-4 flex items-center">
        <FileText class="w-5 h-5 mr-2 text-rose-500" /> Profit per Order Report
      </h2>
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
                <th class="p-4">Order Code</th>
                <th class="p-4 text-right">Revenue</th>
                <th class="p-4 text-right">COGS</th>
                <th class="p-4 text-right">Labor</th>
                <th class="p-4 text-right">Net Profit</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100">
              <tr v-if="ordersProfitLoading && profitOrders.length === 0" class="text-center">
                <td colspan="6" class="p-8 text-gray-400">Loading reports...</td>
              </tr>
              <tr v-else-if="profitOrders.length === 0" class="text-center">
                <td colspan="6" class="p-8 text-gray-400">No completed orders found.</td>
              </tr>
              <tr v-for="order in profitOrders" :key="order.id" class="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
              <td class="p-3">
                <p class="font-bold text-gray-900">{{ order.order_code }}</p>
                <p class="text-[10px] text-gray-400 uppercase tracking-tighter">{{ new Date(order.created_at).toLocaleDateString() }}</p>
              </td>
              <td class="p-3 text-sm text-gray-600">{{ order.product_name }}</td>
              <td class="p-3 text-right text-sm">Rp {{ order.total_price.toLocaleString() }}</td>
              <td class="p-3 text-right text-xs text-rose-600">-Rp {{ order.cogs.toLocaleString() }}</td>
              <td class="p-3 text-right text-xs text-amber-600">-Rp {{ order.labor_cost.toLocaleString() }}</td>
              <td class="p-3 text-right font-bold text-emerald-600">Rp {{ order.net_profit.toLocaleString() }}</td>
            </tr>
          </tbody>
        </table>
        
        <!-- Load More Section -->
        <div v-if="profitOrders.length < totalProfitOrders" class="p-4 border-t border-gray-50 text-center">
            <button 
                @click="loadMoreProfitOrders" 
                :disabled="ordersProfitLoading"
                class="px-6 py-2 text-sm font-medium text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition-all disabled:opacity-50"
            >
                <span v-if="ordersProfitLoading" class="flex items-center">
                    <RefreshCw class="w-4 h-4 mr-2 animate-spin" /> Loading...
                </span>
                <span v-else>Load More Orders</span>
            </button>
        </div>
        </div>
      </div>
    </div>

    <!-- Transaction Modal -->
    <div v-if="selectedFund" class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm" @click.self="closeModal">
      <div class="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-scale-in">
        <div class="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
          <div>
            <h2 class="text-xl font-bold text-gray-900">{{ selectedFund.name }} Transactions</h2>
            <p class="text-sm text-gray-500 mt-1">Current Balance: <span class="font-bold text-gray-900">Rp {{ parseInt(selectedFund.balance).toLocaleString() }}</span></p>
          </div>
          <button @click="closeModal" class="p-2 hover:bg-gray-200 rounded-full transition-colors">
            <X class="w-5 h-5 text-gray-500" />
          </button>
        </div>
        
        <div class="p-6 overflow-y-auto flex-1">
          <div v-if="loading" class="flex justify-center items-center py-12">
            <RefreshCw class="w-8 h-8 text-rose-500 animate-spin" />
          </div>
          <div v-else-if="transactions.length > 0">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
                  <th class="p-3 rounded-tl-lg">Date</th>
                  <th class="p-3">Reference</th>
                  <th class="p-3">Description</th>
                  <th class="p-3 text-right">Debit</th>
                  <th class="p-3 text-right rounded-tr-lg">Credit</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100">
                <tr v-for="trx in transactions" :key="trx.id" class="hover:bg-gray-50/50 transition-colors text-sm">
                  <td class="p-3 whitespace-nowrap text-gray-600">{{ new Date(trx.created_at).toLocaleDateString() }} {{ new Date(trx.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) }}</td>
                  <td class="p-3">
                    <span class="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs uppercase">{{ trx.reference_type }} #{{ trx.reference_id }}</span>
                  </td>
                  <td class="p-3 text-gray-900">{{ trx.description }}</td>
                  <td class="p-3 text-right font-medium" :class="trx.type === 'debit' ? 'text-rose-600' : 'text-gray-300'">
                    <span v-if="trx.type === 'debit'">- Rp {{ parseInt(trx.amount).toLocaleString() }}</span>
                    <span v-else>-</span>
                  </td>
                  <td class="p-3 text-right font-medium" :class="trx.type === 'credit' ? 'text-emerald-600' : 'text-gray-300'">
                    <span v-if="trx.type === 'credit'">+ Rp {{ parseInt(trx.amount).toLocaleString() }}</span>
                    <span v-else>-</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div v-else class="text-center py-12 text-gray-500">
            <p>No transactions found for this fund.</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useFinance } from '@/composables/useFinance';
import { 
  RefreshCw, Wallet, TrendingUp, AlertCircle, FileText, ArrowRight, X, Landmark, Coins, Briefcase, Download, LayoutList, BookOpen
} from 'lucide-vue-next';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const { 
  funds, summary, transactions, loading, 
  profitOrders, totalProfitOrders, currentProfitPage,
  fetchFundsSummary, fetchTransactions, fetchOrdersProfitList, fetchBalanceSheet
} = useFinance();

const selectedFund = ref<any>(null);
const balanceSheet = ref<any>(null);
const ordersProfitLoading = ref(false);

const summaryMetrics = computed(() => {
  if (!summary.value) return {};
  return {
    capital: { label: 'Capital Reserve', value: summary.value.modal_usaha_balance || 0, icon: Briefcase, color: 'bg-blue-500' },
    profit: { label: 'Net Profit (Global)', value: summary.value.total_net_profit_global || 0, icon: TrendingUp, color: 'bg-emerald-500' },
    unpaid: { label: 'Outstanding Fees', value: summary.value.outstanding_worker_fees || 0, icon: AlertCircle, color: 'bg-rose-500' },
    reinvested: { label: 'Reinvested Profit', value: summary.value.reinvested_profit || 0, icon: Coins, color: 'bg-amber-500' },
  };
});

const chartSeries = computed(() => {
  const profits = [...profitOrders.value].map(o => parseInt(o.net_profit)).reverse();
  return [{ name: 'Net Profit', data: profits }];
});

const chartOptions = computed(() => {
  const dates = [...profitOrders.value].map(o => o.order_code).reverse();
  return {
    chart: { type: 'area', fontFamily: 'Inter, sans-serif', toolbar: { show: false }, zoom: { enabled: false } },
    colors: ['#059669'], // emerald-600
    dataLabels: { enabled: false },
    stroke: { curve: 'smooth', width: 2 },
    xaxis: { categories: dates, tooltip: { enabled: false } },
    yaxis: { labels: { formatter: (val: number) => `Rp ${val.toLocaleString()}` } },
    fill: { type: 'gradient', gradient: { shadeIntensity: 1, opacityFrom: 0.4, opacityTo: 0, stops: [0, 90, 100] } },
    tooltip: { y: { formatter: (val: number) => `Rp ${val.toLocaleString()}` } }
  };
});

onMounted(async () => {
  refreshData();
});

const refreshData = async () => {
  await fetchFundsSummary();
  await loadOrdersProfit();
  balanceSheet.value = await fetchBalanceSheet();
};

const loadOrdersProfit = async () => {
  ordersProfitLoading.value = true;
  try {
    await fetchOrdersProfitList(1, 10, false);
  } catch (err) {
    console.error(err);
  } finally {
    ordersProfitLoading.value = false;
  }
};

const loadMoreProfitOrders = async () => {
    if (ordersProfitLoading.value) return;
    ordersProfitLoading.value = true;
    try {
        await fetchOrdersProfitList(currentProfitPage.value + 1, 10, true);
    } catch (err) {
        console.error(err);
    } finally {
        ordersProfitLoading.value = false;
    }
}

const viewTransactions = async (fund: any) => {
  selectedFund.value = fund;
  await fetchTransactions(fund.id);
};

const closeModal = () => {
  selectedFund.value = null;
  transactions.value = [];
};

const generatePDF = () => {
    const doc = new jsPDF();
    
    doc.setFontSize(20);
    doc.text("Financial Report - Happy Bouquet", 14, 22);
    
    doc.setFontSize(11);
    doc.setTextColor(100, 100, 100);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 30);
    
    let y = 45;
    if (summary.value) {
        doc.setFontSize(14);
        doc.setTextColor(0, 0, 0);
        doc.text("Global Financial Summary", 14, y);
        y += 8;
        
        const metrics = [
            ['Capital Reserve', `Rp ${parseInt(summary.value.modal_usaha_balance || 0).toLocaleString()}`],
            ['Net Profit (Global)', `Rp ${parseInt(summary.value.total_net_profit_global || 0).toLocaleString()}`],
            ['Outstanding Fees', `Rp ${parseInt(summary.value.outstanding_worker_fees || 0).toLocaleString()}`],
            ['Reinvested Profit', `Rp ${parseInt(summary.value.reinvested_profit || 0).toLocaleString()}`],
        ];
        
        (doc as any).autoTable({
            startY: y,
            head: [['Metric', 'Amount']],
            body: metrics,
            theme: 'grid',
            headStyles: { fillColor: [225, 29, 72] }
        });
        
        y = (doc as any).lastAutoTable.finalY + 15;
    }
    
    if (profitOrders.value.length > 0) {
        doc.setFontSize(14);
        doc.text("Profit per Order", 14, y);
        
        const orderData = profitOrders.value.map(o => [
            `${o.order_code}`,
            `Rp ${parseInt(o.total_price).toLocaleString()}`,
            `Rp ${parseInt(o.cogs).toLocaleString()}`,
            `Rp ${parseInt(o.labor_cost).toLocaleString()}`,
            `Rp ${parseInt(o.net_profit).toLocaleString()}`
        ]);
        
        (doc as any).autoTable({
            startY: y + 5,
            head: [['Order ID', 'Revenue', 'COGS', 'Labor', 'Net Profit']],
            body: orderData,
            theme: 'striped',
            headStyles: { fillColor: [15, 23, 42] }
        });
    }
    
    doc.save(`HB_Finance_${new Date().toISOString().split('T')[0]}.pdf`);
};
</script>
