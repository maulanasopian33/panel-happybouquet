import { ref } from 'vue';
import { apiFetch, apiJson } from '@/lib/apiFetch';
import type {
  AnnualTaxReport,
  CashFlowReport,
  FinancialBankImport,
  FinancialBankStatementLine,
  FinancialEvidence,
  FinancialPeriodClose,
  FinancialTaxMapping,
  FinancialTaxProfile,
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

  const fetchTaxProfile = async (year: number) => responseData<FinancialTaxProfile | null>(
    await apiJson(`/financial/tax-preparation/${year}/profile`)
  );

  const saveTaxProfile = async (year: number, profile: Record<string, unknown>) => responseData<FinancialTaxProfile>(
    await apiJson(`/financial/tax-preparation/${year}/profile`, {
      method: 'PUT',
      body: JSON.stringify(profile),
    })
  );

  const fetchTaxMappings = async (year: number) => responseData<FinancialTaxMapping[]>(
    await apiJson(`/financial/tax-preparation/${year}/mappings`)
  );

  const saveTaxMapping = async (year: number, mapping: Record<string, unknown>) => responseData<FinancialTaxMapping>(
    await apiJson(`/financial/tax-preparation/${year}/mappings`, {
      method: 'PUT',
      body: JSON.stringify(mapping),
    })
  );

  const fetchAnnualTaxReport = async (year: number) => responseData<AnnualTaxReport>(
    await apiJson(`/financial/tax-preparation/${year}/report`)
  );

  const reviewTransactionTax = async (transactionId: number, mapping: FinancialTaxMapping) => responseData<FinanceTransaction>(
    await apiJson(`/financial/transactions/${transactionId}/tax-review`, {
      method: 'PATCH',
      body: JSON.stringify({
        tax_mapping_id: mapping.id,
        tax_label: mapping.tax_label,
        tax_code: mapping.tax_code,
        tax_treatment: mapping.tax_treatment,
      }),
    })
  );

  const downloadAnnualTaxReportCsv = async (year: number) => {
    const response = await apiFetch(`/financial/tax-preparation/${year}/report.csv`);
    if (!response.ok) return responseData<never>(response);
    return response.blob();
  };

  const fetchPeriodCloses = async () => responseData<FinancialPeriodClose[]>(
    await apiJson('/financial/period-closes')
  );

  const closeFinancialPeriod = async (period: Record<string, unknown>) => responseData<FinancialPeriodClose>(
    await apiJson('/financial/period-closes', {
      method: 'POST',
      body: JSON.stringify(period),
    })
  );

  const reopenFinancialPeriod = async (id: number, reason: string) => responseData<FinancialPeriodClose>(
    await apiJson(`/financial/period-closes/${id}/reopen`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    })
  );

  const fetchBankImports = async () => responseData<FinancialBankImport[]>(
    await apiJson('/financial/bank-imports')
  );

  const fetchBankImport = async (id: number) => responseData<FinancialBankImport>(
    await apiJson(`/financial/bank-imports/${id}`)
  );

  const uploadBankCsv = async (fundId: number, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiFetch(`/financial/bank-imports/${fundId}`, {
      method: 'POST',
      body: formData,
    });
    return responseData<FinancialBankImport>(response);
  };

  const matchBankLine = async (lineId: number, transactionId: number) => responseData<FinancialBankStatementLine>(
    await apiJson(`/financial/bank-lines/${lineId}/match`, {
      method: 'POST',
      body: JSON.stringify({ transaction_id: transactionId }),
    })
  );

  const fetchBankLineMatches = async (lineId: number) => responseData<FinanceTransaction[]>(
    await apiJson(`/financial/bank-lines/${lineId}/matches`)
  );

  const createTransactionFromBankLine = async (lineId: number, category: string) => responseData<FinanceTransaction>(
    await apiJson(`/financial/bank-lines/${lineId}/create-transaction`, {
      method: 'POST',
      body: JSON.stringify({ category }),
    })
  );

  const fetchEvidence = async (transactionId: number) => responseData<FinancialEvidence[]>(
    await apiJson(`/financial/transactions/${transactionId}/evidence`)
  );

  const uploadEvidence = async (transactionId: number, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiFetch(`/financial/transactions/${transactionId}/evidence`, {
      method: 'POST',
      body: formData,
    });
    return responseData<FinancialEvidence>(response);
  };

  const deleteEvidence = async (id: number) => responseData<FinancialEvidence>(
    await apiJson(`/financial/evidence/${id}`, { method: 'DELETE' })
  );

  const downloadEvidence = async (id: number) => {
    const response = await apiFetch(`/financial/evidence/${id}/download`);
    if (!response.ok) return responseData<never>(response);
    return response.blob();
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
    deleteTransaction,
    fetchTaxProfile,
    saveTaxProfile,
    fetchTaxMappings,
    saveTaxMapping,
    fetchAnnualTaxReport,
    reviewTransactionTax,
    downloadAnnualTaxReportCsv,
    fetchPeriodCloses,
    closeFinancialPeriod,
    reopenFinancialPeriod,
    fetchBankImports,
    fetchBankImport,
    uploadBankCsv,
    fetchBankLineMatches,
    matchBankLine,
    createTransactionFromBankLine,
    fetchEvidence,
    uploadEvidence,
    deleteEvidence,
    downloadEvidence,
  };
}
