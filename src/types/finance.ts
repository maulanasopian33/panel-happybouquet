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
  tax_mapping_id?: number | null;
  tax_code?: string | null;
  tax_label?: string | null;
  tax_treatment?: string;
  tax_review_status?: 'needs_review' | 'reviewed';
  evidence?: FinancialEvidence[];
  fundAccount?: Pick<FundAccount, 'id' | 'name' | 'fund_type'>;
}

export interface FinancialEvidence {
  id: number;
  fund_transaction_id: number;
  original_name: string;
  mime_type: string;
  file_size: number;
  createdAt: string;
}

export interface FinancialTaxProfile {
  tax_year: number;
  taxpayer_type: string;
  taxpayer_name: string | null;
  tax_id_masked: string | null;
  accounting_basis: 'cash' | 'accrual';
  tax_regime: string | null;
  is_pkp: boolean | null;
  fiscal_start_date: string;
  fiscal_end_date: string;
  consultant_notes: string | null;
}

export interface FinancialTaxMapping {
  id: number;
  tax_year: number;
  operational_category: string;
  tax_code: string | null;
  tax_label: string;
  tax_treatment: string;
  notes: string | null;
  is_active: boolean;
}

export interface FinancialPeriodClose {
  id: number;
  period_start: string;
  period_end: string;
  status: 'closed' | 'reopened';
  closed_at: string;
  close_note: string | null;
  reopened_at: string | null;
  reopen_reason: string | null;
}

export interface FinancialBankImport {
  id: number;
  fund_account_id: number;
  original_name: string;
  row_count: number;
  createdAt: string;
  fundAccount?: Pick<FundAccount, 'id' | 'name'>;
  rows?: FinancialBankStatementLine[];
}

export interface FinancialBankStatementLine {
  id: number;
  row_number: number;
  transaction_date: string;
  description: string;
  amount: number | string;
  type: TransactionType;
  reference_number: string | null;
  status: 'unmatched' | 'matched' | 'duplicate';
  matched_transaction_id: number | null;
}

export interface AnnualTaxReport {
  tax_year: number;
  fiscal_period: { from: string; to: string };
  scope_note: string;
  profile: FinancialTaxProfile | null;
  mappings: FinancialTaxMapping[];
  totals: Record<string, { credit: number; debit: number; net: number }>;
  review: { reviewed: number; needs_review: number; missing_evidence: number };
  transactions: FinanceTransaction[];
  product_sales: ProductSalesReport;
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
