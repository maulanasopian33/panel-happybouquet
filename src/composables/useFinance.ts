import { ref } from 'vue';
import { apiJson } from '@/lib/apiFetch';

export function useFinance() {
  const funds = ref<any[]>([]);
  const summary = ref<any>(null);
  const transactions = ref<any[]>([]);
  const loading = ref(false);
  const totalTransactions = ref(0);
  const profitOrders = ref<any[]>([]);
  const totalProfitOrders = ref(0);
  const currentProfitPage = ref(1);

  const fetchFundsSummary = async () => {
    loading.value = true;
    try {
      const response = await apiJson('/reports/summary');
      const data = await response.json();
      if (data.status) {
        summary.value = data.data;
        funds.value = Object.values(data.data.fund_accounts || {});
      }
    } catch (error) {
      console.error('Error fetching global financial summary:', error);
    } finally {
      loading.value = false;
    }
  };

  const fetchTransactions = async (fundId: number, page = 1, limit = 20) => {
    loading.value = true;
    try {
      const response = await apiJson(`/financial/funds/${fundId}/transactions?page=${page}&limit=${limit}`);
      const data = await response.json();
      if (data.status) {
        transactions.value = data.data.transactions;
        totalTransactions.value = data.data.total;
      }
    } catch (error) {
      console.error('Error fetching transactions:', error);
    } finally {
      loading.value = false;
    }
  };

  const fetchOrdersProfitList = async (page = 1, limit = 10, append = false) => {
    loading.value = true;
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
    } catch (error) {
      console.error('Error fetching orders profit list:', error);
      throw error;
    } finally {
      loading.value = false;
    }
  };

  const fetchOrderFinancialReport = async (orderId: number) => {
    loading.value = true;
    try {
      const response = await apiJson(`/reports/orders/${orderId}`);
      const data = await response.json();
      if (!data.status) throw new Error(data.message);
      return data.data;
    } catch (error) {
      throw error;
    } finally {
      loading.value = false;
    }
  };

  const fetchBalanceSheet = async () => {
    loading.value = true;
    try {
      const response = await apiJson('/reports/balance-sheet');
      const data = await response.json();
      if (!data.status) throw new Error(data.message);
      return data.data;
    } catch (error) {
      console.error('Error fetching balance sheet:', error);
      throw error;
    } finally {
      loading.value = false;
    }
  };

  const createTransaction = async (data: any) => {
    loading.value = true;
    try {
      const response = await apiJson('/financial/transactions', {
        method: 'POST',
        body: JSON.stringify(data)
      });
      const resData = await response.json();
      if (!resData.status) throw new Error(resData.message);
      return resData.data;
    } finally {
      loading.value = false;
    }
  };

  const updateTransaction = async (id: number, data: any) => {
    loading.value = true;
    try {
      const response = await apiJson(`/financial/transactions/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data)
      });
      const resData = await response.json();
      if (!resData.status) throw new Error(resData.message);
      return resData.data;
    } finally {
      loading.value = false;
    }
  };

  const deleteTransaction = async (id: number) => {
    loading.value = true;
    try {
      const response = await apiJson(`/financial/transactions/${id}`, {
        method: 'DELETE'
      });
      const resData = await response.json();
      if (!resData.status) throw new Error(resData.message);
      return true;
    } finally {
      loading.value = false;
    }
  };

  return {
    funds,
    summary,
    transactions,
    loading,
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
