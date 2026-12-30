import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiJson } from '../src/lib/apiFetch';
import { invoiceService } from '../src/services/invoiceService';
import InvoiceListView from '../src/views/invoice/InvoiceListView.vue';

vi.mock('../src/lib/apiFetch', () => ({ apiJson: vi.fn() }));
vi.mock('../src/services/invoiceService', () => ({
  invoiceService: {
    getInvoice: vi.fn(),
    downloadUrl: vi.fn(() => '/api/invoices/1/download'),
  },
}));

describe('InvoiceListView', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(apiJson).mockResolvedValue({
      json: async () => ({
        status: true,
        data: {
          orders: [
            { id: 1, order_code: 'HB-PAID', customer_name: 'Pelanggan Lunas', payment_status: 'paid', status: 'confirmed', total_price: 150000 },
            { id: 2, order_code: 'HB-UNPAID', customer_name: 'Pelanggan Belum Lunas', payment_status: 'unpaid', status: 'pending', total_price: 90000 },
            { id: 'HB-ONLINE', order_code: 'HB-ONLINE', is_public: true, customer_name: 'Pelanggan Online', payment_status: 'paid', status: 'confirmed', total_price: 200000 },
          ],
          total: 3,
          totalPages: 1,
        },
      }),
    } as Response);
  });

  it('menyediakan tagihan untuk order reguler dan online, termasuk yang belum lunas', async () => {
    const wrapper = mount(InvoiceListView);
    await flushPromises();

    const unpaidRows = [
      ...wrapper.findAll('tbody tr'),
      ...wrapper.findAll('ul[aria-label="Daftar invoice pesanan"] li'),
    ].filter((row) => row.text().includes('HB-UNPAID'));
    const paidRows = [
      ...wrapper.findAll('tbody tr'),
      ...wrapper.findAll('ul[aria-label="Daftar invoice pesanan"] li'),
    ].filter((row) => row.text().includes('HB-PAID'));
    const publicRows = [
      ...wrapper.findAll('tbody tr'),
      ...wrapper.findAll('ul[aria-label="Daftar invoice pesanan"] li'),
    ].filter((row) => row.text().includes('HB-ONLINE'));

    expect(unpaidRows).toHaveLength(2);
    expect(unpaidRows.every((row) => row.findAll('button').length === 2)).toBe(true);
    expect(paidRows.every((row) => row.findAll('button').length === 2)).toBe(true);
    expect(publicRows).toHaveLength(2);
    expect(publicRows.every((row) => row.findAll('button').length === 2)).toBe(true);
  });

  it('meminta PDF tersimpan untuk invoice yang belum lunas', async () => {
    vi.mocked(invoiceService.getInvoice).mockResolvedValue({
      invoice_number: 'INV-2026-12-0001',
      order_id: 2,
      payment_status: 'unpaid',
    });
    const wrapper = mount(InvoiceListView);
    await flushPromises();
    const unpaidRow = wrapper.findAll('tbody tr').find((row) => row.text().includes('HB-UNPAID'));

    await unpaidRow?.findAll('button')[1].trigger('click');
    await flushPromises();

    expect(invoiceService.getInvoice).toHaveBeenCalledWith(2);
    expect(wrapper.text()).toContain('Belum lunas');
  });

  it('mengirim pencarian ke API dan memulai ulang dari halaman pertama', async () => {
    const wrapper = mount(InvoiceListView);
    await flushPromises();

    await wrapper.get('input[type="search"]').setValue('Pelanggan Lunas');
    await new Promise((resolve) => setTimeout(resolve, 275));
    await flushPromises();

    expect(apiJson).toHaveBeenLastCalledWith('/orders?page=1&limit=5&q=Pelanggan+Lunas');
  });
});
