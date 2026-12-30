import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiJson } from '../src/lib/apiFetch';
import { useFinance } from '../src/composables/useFinance';

vi.mock('../src/lib/apiFetch', () => ({
  apiJson: vi.fn(),
}));

const mockedApiJson = vi.mocked(apiJson);

const response = (data: unknown, status = true, ok = true) => ({
  ok,
  json: vi.fn().mockResolvedValue({ status, data, message: status ? undefined : 'Permintaan ditolak' }),
}) as unknown as Response;

describe('useFinance', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('meneruskan filter ledger dan menyimpan hasil pagination', async () => {
    mockedApiJson.mockResolvedValue(response({
      transactions: [{ id: 8, type: 'credit', amount: '150000' }],
      total: 21,
      page: 2,
      limit: 20,
      totalPages: 2,
    }));

    const finance = useFinance();
    const result = await finance.fetchTransactions({
      from: '2026-12-01',
      to: '2026-12-31',
      fund_account_id: 3,
      type: 'credit',
      category: 'penjualan',
      q: 'bunga',
      page: 2,
      limit: 20,
    });

    const requestUrl = mockedApiJson.mock.calls[0][0];
    expect(requestUrl).toContain('/financial/transactions?');
    expect(new URLSearchParams(requestUrl.split('?')[1]).toString()).toBe(
      'from=2026-12-01&to=2026-12-31&fund_account_id=3&type=credit&category=penjualan&q=bunga&page=2&limit=20'
    );
    expect(result.totalPages).toBe(2);
    expect(finance.transactions.value).toHaveLength(1);
    expect(finance.totalTransactions.value).toBe(21);
  });

  it('memanggil laporan arus kas dan penjualan sesuai periode', async () => {
    mockedApiJson
      .mockResolvedValueOnce(response({
        period: { from: '2026-12-01', to: '2026-12-31' },
        cash_in: 100,
        cash_out: 20,
        net_cash_flow: 80,
        by_category: [],
      }))
      .mockResolvedValueOnce(response({
        period: { from: '2026-12-01', to: '2026-12-31' },
        products: [],
      }));

    const finance = useFinance();
    await finance.fetchCashFlowReport('2026-12-01', '2026-12-31');
    await finance.fetchProductSalesReport('2026-12-01', '2026-12-31');

    expect(mockedApiJson.mock.calls[0][0]).toBe('/financial/cash-flow?from=2026-12-01&to=2026-12-31');
    expect(mockedApiJson.mock.calls[1][0]).toBe('/reports/products?from=2026-12-01&to=2026-12-31&limit=20');
  });

  it('mengirim alasan sebagai body pembalikan dan menampilkan error API', async () => {
    mockedApiJson.mockResolvedValueOnce(response({ id: 21, reversal_of_id: 17 }));
    const finance = useFinance();
    await finance.deleteTransaction(17, 'Nominal salah');

    expect(mockedApiJson).toHaveBeenCalledWith('/financial/transactions/17', {
      method: 'DELETE',
      body: JSON.stringify({ reason: 'Nominal salah' }),
    });

    mockedApiJson.mockResolvedValueOnce(response(null, false, false));
    await expect(finance.deleteTransaction(18, 'Koreksi')).rejects.toThrow('Permintaan ditolak');
    expect(finance.error.value).toBe('Permintaan ditolak');
  });
});
