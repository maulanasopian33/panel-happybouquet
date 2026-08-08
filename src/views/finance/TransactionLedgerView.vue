<template>
  <div class="space-y-6 animate-fade-in">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">General Ledger</h1>
        <p class="text-sm text-gray-500 mt-1">Manage manual entries and monitor all financial perimeters.</p>
      </div>
      <button @click="openCreateModal" class="flex items-center space-x-2 bg-slate-900 text-white px-6 py-3 rounded-2xl hover:bg-slate-800 transition-all shadow-xl shadow-slate-200 font-bold">
        <PlusCircle class="w-5 h-5" />
        <span>New Transaction</span>
      </button>
    </div>

    <!-- Filter & Account Selection -->
    <div class="flex flex-col md:flex-row gap-4 items-end">
       <div class="w-full md:w-64">
          <label class="block text-xs font-bold text-gray-400 uppercase mb-1">Source account</label>
          <select v-model="selectedFundId" class="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl outline-none focus:border-rose-500 transition-all font-medium text-sm">
             <option v-for="fund in funds" :key="fund.id" :value="fund.id">{{ fund.name }} (Rp {{ parseInt(fund.balance).toLocaleString() }})</option>
          </select>
       </div>
       <button @click="refreshLedger" class="p-3 bg-white border border-slate-200 rounded-xl hover:bg-slate-50">
          <RefreshCw class="w-5 h-5 text-slate-500" :class="{ 'animate-spin': loading }" />
       </button>
    </div>

    <!-- Ledger Table -->
    <div class="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
       <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-gray-50 text-gray-400 text-[10px] font-black uppercase tracking-widest">
                <th class="p-5">Date</th>
                <th class="p-5">Ref Type</th>
                <th class="p-5">Description</th>
                <th class="p-5 text-right">Amount</th>
                <th class="p-5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-50">
              <tr v-if="loading && transactions.length === 0" class="text-center">
                 <td colspan="5" class="p-20">
                    <Loader2 class="w-10 h-10 text-rose-500 animate-spin mx-auto mb-4" />
                    <p class="text-gray-400 animate-pulse">Fetching ledger data...</p>
                 </td>
              </tr>
              <tr v-else-if="transactions.length === 0" class="text-center p-20">
                 <td colspan="5" class="p-20 text-gray-400">No transactions recorded for this account.</td>
              </tr>
              <tr v-for="trx in transactions" :key="trx.id" class="hover:bg-gray-50/50 transition-colors">
                <td class="p-5 whitespace-nowrap">
                  <div class="text-sm font-bold text-gray-900">{{ new Date(trx.created_at).toLocaleDateString() }}</div>
                  <div class="text-[10px] text-gray-400">{{ new Date(trx.created_at).toLocaleTimeString() }}</div>
                </td>
                <td class="p-5">
                   <span :class="`px-2 py-1 rounded text-[10px] font-black uppercase tracking-tighter ${getRefColor(trx.reference_type)}`">
                      {{ trx.reference_type }} #{{ trx.reference_id || 'N/A' }}
                   </span>
                </td>
                <td class="p-5">
                   <p class="text-sm text-gray-600 line-clamp-1 max-w-xs">{{ trx.description }}</p>
                </td>
                <td class="p-5 text-right">
                   <div :class="`text-sm font-black ${trx.type === 'credit' ? 'text-emerald-600' : 'text-rose-600'}`">
                      {{ trx.type === 'credit' ? '+' : '-' }} Rp {{ parseInt(trx.amount).toLocaleString() }}
                   </div>
                </td>
                <td class="p-5 text-center">
                   <div v-if="trx.reference_type === 'manual'" class="flex items-center justify-center space-x-2">
                       <button @click="openEditModal(trx)" class="p-2 hover:bg-blue-50 text-blue-500 rounded-lg transition-colors">
                          <Edit3 class="w-4 h-4" />
                       </button>
                       <button @click="handleDelete(trx.id)" class="p-2 hover:bg-rose-50 text-rose-500 rounded-lg transition-colors">
                          <Trash2 class="w-4 h-4" />
                       </button>
                   </div>
                   <div v-else class="text-[10px] font-bold text-gray-300 uppercase italic">Immutable</div>
                </td>
              </tr>
            </tbody>
          </table>
       </div>
    </div>

    <!-- Transaction Entry Modal -->
    <TransactionFormModal 
      :is-open="isModalOpen"
      :funds="funds"
      :initial-data="editingTrx"
      @close="isModalOpen = false"
      @success="handleSuccess"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { useFinance } from '@/composables/useFinance';
import { useToast } from '@/composables/useToast';
import { RefreshCw, PlusCircle, Edit3, Trash2, Loader2 } from 'lucide-vue-next';
import TransactionFormModal from '@/components/finance/TransactionFormModal.vue';

const { 
  funds, transactions, loading, 
  fetchFundsSummary, fetchTransactions, createTransaction, updateTransaction, deleteTransaction 
} = useFinance();
const toast = useToast();

const selectedFundId = ref(0);
const isModalOpen = ref(false);
const editingTrx = ref<any>(null);

onMounted(async () => {
  await fetchFundsSummary();
  if (funds.value.length > 0) {
    selectedFundId.value = funds.value[0].id;
  }
});

watch(selectedFundId, (newId) => {
  if (newId > 0) refreshLedger();
});

const refreshLedger = async () => {
  if (selectedFundId.value > 0) {
    await fetchTransactions(selectedFundId.value, 1, 50);
  }
};

const openCreateModal = () => {
  editingTrx.value = null;
  isModalOpen.value = true;
};

const openEditModal = (trx: any) => {
  editingTrx.value = { ...trx };
  isModalOpen.value = true;
};

const handleSuccess = async (data: any) => {
  try {
    if (data.id) {
      await updateTransaction(data.id, data);
      toast.success('Transaction updated');
    } else {
      await createTransaction(data);
      toast.success('Transaction posted');
    }
    isModalOpen.value = false;
    await fetchFundsSummary();
    await refreshLedger();
  } catch (err: any) {
    toast.error(err.message || 'Action failed');
  }
};

const handleDelete = async (id: number) => {
  if (!confirm('Permanent delete this manual entry? Fund balance will be auto-adjusted.')) return;
  try {
    await deleteTransaction(id);
    toast.success('Transaction deleted');
    await fetchFundsSummary();
    await refreshLedger();
  } catch (err: any) {
    toast.error(err.message || 'Delete failed');
  }
};

const getRefColor = (type: string) => {
  switch(type) {
    case 'order': return 'bg-blue-100 text-blue-700';
    case 'cost_item': return 'bg-amber-100 text-amber-700';
    case 'profit_allocation': return 'bg-emerald-100 text-emerald-700';
    default: return 'bg-gray-100 text-gray-700';
  }
};
</script>
