import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiJson } from '../src/lib/apiFetch';
import { useOrder } from '../src/composables/useOrder';

vi.mock('../src/lib/apiFetch', () => ({ apiJson: vi.fn() }));

const mockedApiJson = vi.mocked(apiJson);
const response = (data: unknown, status = true) => ({
  json: vi.fn().mockResolvedValue({ status, data, message: status ? undefined : 'Permintaan ditolak' }),
}) as unknown as Response;

describe('useOrder', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('mengonfirmasi sisa pembayaran order online menggunakan kode order', async () => {
    mockedApiJson.mockResolvedValue(response({ orders: [], total: 0 }));

    await useOrder().confirmRemainingPayment('HB-261231-0001');

    expect(mockedApiJson).toHaveBeenNthCalledWith(1, '/orders/HB-261231-0001/confirm-remaining-payment', {
      method: 'PATCH',
    });
  });
});
