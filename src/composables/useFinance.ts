import { ref } from 'vue';
import { apiJson } from '@/lib/apiFetch';
import type {
  CashFlowReport,
  FinanceSummary,
  FinanceTransaction,
  FinanceTransactionFilters,
  FinanceTransactionPage,
  FundAccount,
  ProductSalesReport,
} from '@/types/finance';

interface ApiResponse<T> {
  status: boolean;
  message?: string;
  data: T;
}

const responseData = async <T>(response: Response): Promise<T> => {
  const result = await response.json() as ApiResponse<T>;
  if (!response.ok || !result.status) {
    throw new Error(result.message || 'Permintaan ke server gagal');
  }
  return result.data;
};

const errorMessage = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

export function useFinance() {
  const funds = ref<FundAccount[]>([]);
  const summary = ref<FinanceSummary | null>(null);
  const transactions = ref<FinanceTransaction[]>([]);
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
      const data = await responseData<FinanceSummary>(response);
      summary.value = data;
      funds.value = Object.values(data.fund_accounts || {});
    } catch (err) {
      console.error('Gagal memuat ringkasan keuangan:', err);
      error.value = errorMessage(err, 'Gagal memuat ringkasan keuangan');
    } finally {
      loading.value = false;
    }
  };

  const fetchTransactions = async (filters: FinanceTransactionFilters = {}) => {
    loading.value = true;
    error.value = null;
    try {
      const query = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          query.set(key, String(value));
        }
      });
      const response = await apiJson(`/financial/transactions?${query.toString()}`);
      const data = await responseData<FinanceTransactionPage>(response);
      transactions.value = data.transactions;
      totalTransactions.value = data.total;
      return data;
    } catch (err) {
      console.error('Gagal memuat transaksi:', err);
      error.value = errorMessage(err, 'Gagal memuat transaksi');
      throw err;
    } finally {
      loading.value = false;
    }
  };

  const fetchCashFlowReport = async (from: string, to: string) => {
    loading.value = true;
    error.value = null;
    try {
      const query = new URLSearchParams({ from, to });
      const response = await apiJson(`/financial/cash-flow?${query.toString()}`);
      return await responseData<CashFlowReport>(response);
    } catch (err) {
      console.error('Gagal memuat laporan arus kas:', err);
      error.value = errorMessage(err, 'Gagal memuat laporan arus kas');
      throw err;
    } finally {
      loading.value = false;
    }
  };

  const fetchProductSalesReport = async (from: string, to: string, limit = 20) => {
    loading.value = true;
    error.value = null;
    try {
      const query = new URLSearchParams({ from, to, limit: String(limit) });
      const response = await apiJson(`/reports/products?${query.toString()}`);
      return await responseData<ProductSalesReport>(response);
    } catch (err) {
      console.error('Gagal memuat laporan penjualan produk:', err);
      error.value = errorMessage(err, 'Gagal memuat laporan penjualan produk');
      throw err;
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
    } catch (err) {
      console.error('Error fetching orders profit list:', err);
      error.value = errorMessage(err, 'Gagal memuat daftar profit');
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
    } catch (err) {
      console.error('Error fetching order financial report:', err);
      error.value = errorMessage(err, 'Gagal memuat laporan keuangan');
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
    } catch (err) {
      console.error('Error fetching balance sheet:', err);
      error.value = errorMessage(err, 'Gagal memuat neraca');
      throw err;
    } finally {
      loading.value = false;
    }
  };

  const createTransaction = async (data: Partial<FinanceTransaction> & {
    fund_account_id: number;
    amount: number;
    type: 'credit' | 'debit';
    description: string;
  }) => {
    loading.value = true;
    error.value = null;
    try {
      const response = await apiJson('/financial/transactions', {
        method: 'POST',
        body: JSON.stringify(data)
      });
      return await responseData<FinanceTransaction>(response);
    } catch (err) {
      console.error('Error creating transaction:', err);
      error.value = errorMessage(err, 'Gagal membuat transaksi');
      throw err;
    } finally {
      loading.value = false;
    }
  };

  const updateTransaction = async (id: number, data: Partial<FinanceTransaction>) => {
    loading.value = true;
    error.value = null;
    try {
      const response = await apiJson(`/financial/transactions/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data)
      });
      return await responseData<FinanceTransaction>(response);
    } catch (err) {
      console.error('Error updating transaction:', err);
      error.value = errorMessage(err, 'Gagal mengupdate transaksi');
      throw err;
    } finally {
      loading.value = false;
    }
  };

  const deleteTransaction = async (id: number, reason?: string) => {
    loading.value = true;
    error.value = null;
    try {
      const response = await apiJson(`/financial/transactions/${id}`, {
        method: 'DELETE',
        body: JSON.stringify({ reason }),
      });
      await responseData<FinanceTransaction>(response);
      return true;
    } catch (err) {
      console.error('Error deleting transaction:', err);
      error.value = errorMessage(err, 'Gagal menghapus transaksi');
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
    fetchCashFlowReport,
    fetchProductSalesReport,
    fetchOrdersProfitList,
    fetchOrderFinancialReport,
    fetchBalanceSheet,
    createTransaction,
    updateTransaction,
    deleteTransaction
  };
}
