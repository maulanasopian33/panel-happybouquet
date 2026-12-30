export type TransactionType = 'credit' | 'debit';

export interface FundAccount {
  id: number;
  name: string;
  fund_type?: string;
  balance: number | string;
}

export interface FinanceTransaction {
  id: number;
  fund_account_id: number;
  amount: number | string;
  type: TransactionType;
  reference_type: string;
  reference_id: number | null;
  description: string | null;
  transaction_date: string;
  category: string | null;
  payment_method: string | null;
  reference_number: string | null;
  is_cash_movement?: boolean;
  reversal_of_id: number | null;
  created_by: number | null;
  updated_by: number | null;
  edit_history: Array<Record<string, unknown>> | null;
  fundAccount?: Pick<FundAccount, 'id' | 'name' | 'fund_type'>;
}

export interface FinanceTransactionFilters {
  from?: string;
  to?: string;
  fund_account_id?: number;
  type?: TransactionType;
  category?: string;
  q?: string;
  page?: number;
  limit?: number;
}

export interface FinanceSummary {
  total_orders: number;
  total_orders_today: number;
  paid_orders: number;
  pending_orders: number;
  total_revenue: number;
  total_cogs: number;
  total_labor_cost: number;
  gross_profit: number;
  net_profit: number;
  outstanding_worker_fees: number;
  reinvested_profit: number;
  fund_accounts: Record<string, FundAccount>;
}

export interface FinanceTransactionPage {
  transactions: FinanceTransaction[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CashFlowCategory {
  category: string;
  cash_in: number;
  cash_out: number;
  net: number;
}

export interface CashFlowReport {
  period: { from: string; to: string };
  cash_in: number;
  cash_out: number;
  net_cash_flow: number;
  by_category: CashFlowCategory[];
}

export interface ProductSalesRow {
  product_id: number;
  product_name: string;
  units_sold: number;
  order_count: number;
  revenue: number;
  average_order_value: number;
  cogs: number;
  labor_cost: number;
  gross_profit: number;
  net_profit: number;
  margin_percent: number;
}

export interface ProductSalesReport {
  period: { from: string; to: string };
  products: ProductSalesRow[];
}
