import { ref } from 'vue';
import { apiJson } from '@/lib/apiFetch';

export function useFinance() {
  const funds = ref<any[]>([]);
  const summary = ref<any>(null);
  const transactions = ref<any[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);
  const totalTransactions = ref(0);
  const profitOrders = ref<any[]>([]);
  const totalProfitOrders = ref(0);
  const currentProfitPage = ref(1);

  const fetchFundsSummary = async () => {
    loading.value = true;
    error.value = null;
    try {
      const response = await apiJson('/reports/summary');
      const data = await response.json();
      if (data.status) {
        summary.value = data.data;
        funds.value = Object.values(data.data.fund_accounts || {});
      }
    } catch (err) {
      console.error('Error fetching global financial summary:', err);
      error.value = 'Gagal memuat ringkasan keuangan';
    } finally {
      loading.value = false;
    }
  };

  const fetchTransactions = async (fundId: number, page = 1, limit = 20) => {
    loading.value = true;
    error.value = null;
    try {
      const response = await apiJson(`/financial/funds/${fundId}/transactions?page=${page}&limit=${limit}`);
      const data = await response.json();
      if (data.status) {
        transactions.value = data.data.transactions;
        totalTransactions.value = data.data.total;
      }
    } catch (err) {
      console.error('Error fetching transactions:', err);
      error.value = 'Gagal memuat transaksi';
    } finally {
      loading.value = false;
    }
  };

  const fetchOrdersProfitList = async (page = 1, limit = 10, append = false) => {
    loading.value = true;
    error.value = null;
    try {
      const response = await apiJson(`/reports/orders?page=${page}&limit=${limit}`);
      const data = await response.json();
      if (!data.status) throw new Error(data.message);

      if (append) {
        profitOrders.value = [...profitOrders.value, ...data.data.orders];
      } else {
        profitOrders.value = data.data.orders;
      }

      totalProfitOrders.value = data.data.total;
      currentProfitPage.value = page;

      return data.data;
    } catch (err: any) {
      console.error('Error fetching orders profit list:', err);
      error.value = err.message || 'Gagal memuat daftar profit';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  const fetchOrderFinancialReport = async (orderId: number) => {
    loading.value = true;
    error.value = null;
    try {
      const response = await apiJson(`/reports/orders/${orderId}`);
      const data = await response.json();
      if (!data.status) throw new Error(data.message);
      return data.data;
    } catch (err: any) {
      console.error('Error fetching order financial report:', err);
      error.value = err.message || 'Gagal memuat laporan keuangan';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  const fetchBalanceSheet = async () => {
    loading.value = true;
    error.value = null;
    try {
      const response = await apiJson('/reports/balance-sheet');
      const data = await response.json();
      if (!data.status) throw new Error(data.message);
      return data.data;
    } catch (err: any) {
      console.error('Error fetching balance sheet:', err);
      error.value = err.message || 'Gagal memuat neraca';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  const createTransaction = async (data: any) => {
    loading.value = true;
    error.value = null;
    try {
      const response = await apiJson('/financial/transactions', {
        method: 'POST',
        body: JSON.stringify(data)
      });
      const resData = await response.json();
      if (!resData.status) throw new Error(resData.message);
      return resData.data;
    } catch (err: any) {
      console.error('Error creating transaction:', err);
      error.value = err.message || 'Gagal membuat transaksi';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  const updateTransaction = async (id: number, data: any) => {
    loading.value = true;
    error.value = null;
    try {
      const response = await apiJson(`/financial/transactions/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data)
      });
      const resData = await response.json();
      if (!resData.status) throw new Error(resData.message);
      return resData.data;
    } catch (err: any) {
      console.error('Error updating transaction:', err);
      error.value = err.message || 'Gagal mengupdate transaksi';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  const deleteTransaction = async (id: number) => {
    loading.value = true;
    error.value = null;
    try {
      const response = await apiJson(`/financial/transactions/${id}`, {
        method: 'DELETE'
      });
      const resData = await response.json();
      if (!resData.status) throw new Error(resData.message);
      return true;
    } catch (err: any) {
      console.error('Error deleting transaction:', err);
      error.value = err.message || 'Gagal menghapus transaksi';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  return {
    funds,
    summary,
    transactions,
    loading,
    error,
    totalTransactions,
    profitOrders,
    totalProfitOrders,
    currentProfitPage,
    fetchFundsSummary,
    fetchTransactions,
    fetchOrdersProfitList,
    fetchOrderFinancialReport,
    fetchBalanceSheet,
    createTransaction,
    updateTransaction,
    deleteTransaction
  };
}
