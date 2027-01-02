import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import PublicOrderDetail from '../src/views/order/PublicOrderDetail.vue'

const mocks = vi.hoisted(() => ({
  getOrderById: vi.fn(),
  route: { params: { id: 'HB-270102-1234' } },
}))

vi.mock('vue-router', () => ({ useRoute: () => mocks.route }))
vi.mock('../src/composables/useOrder', async () => {
  const { ref } = await import('vue')
  return {
    useOrder: () => ({
      getOrderById: mocks.getOrderById,
      loading: ref(false),
      error: ref(null),
    }),
  }
})
vi.mock('../src/lib/apiFetch', () => ({ apiJson: vi.fn() }))
vi.mock('../src/services/invoiceService', () => ({
  invoiceService: { downloadUrl: vi.fn(() => '/api/invoices/HB-270102-1234/download') },
}))

const refundedOrder = () => ({
  id: 'HB-270102-1234',
  order_code: 'HB-270102-1234',
  status: 'cancelled',
  payment_status: 'refunded',
  channel: 'Web',
  payment_method_name: 'DP 50%',
  total_price: 350_000,
  amount_due_now: 175_000,
  remaining_amount: 175_000,
  paid_amount: 0,
  refund_amount: 175_000,
  payments: [
    { type: 'dp', amount: 175_000, at: '2027-01-02T09:00:00.000Z', actor: 7 },
    { type: 'refund', amount: 175_000, at: '2027-01-02T10:00:00.000Z', actor: 8 },
  ],
  items: [],
  customer_name: 'Pelanggan Uji',
  customer_phone: '081234567890',
  createdAt: '2027-01-02T08:00:00.000Z',
  updatedAt: '2027-01-02T10:00:00.000Z',
})

const partialOrder = () => ({
  ...refundedOrder(),
  status: 'in_production',
  payment_status: 'partial',
  paid_amount: 175_000,
  refund_amount: 0,
  payments: [{ type: 'dp', amount: 175_000, at: '2027-01-02T09:00:00.000Z', actor: 7 }],
})

const pendingOrder = () => ({
  ...refundedOrder(),
  status: 'pending',
  payment_status: 'unpaid',
  paid_amount: 0,
  refund_amount: 0,
  payments: [],
  delivery_address: 'Alamat lama',
  shipping_cost: 0,
  shipping_option_name: 'Kurir standar',
  reservation_expires_at: '2027-01-03T10:00:00.000Z',
})

const mountDetail = () => mount(PublicOrderDetail, {
  global: { stubs: { RouterLink: { template: '<a><slot /></a>' } } },
})

describe('PublicOrderDetail kesiapan produksi', () => {
  beforeEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
    vi.clearAllMocks()
    mocks.route.params.id = 'HB-270102-1234'
  })

  it('memisahkan nominal refund dan mewajibkan refresh setelah snapshot berumur satu menit', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2027-01-02T10:00:00.000Z'))
    mocks.getOrderById
      .mockResolvedValueOnce(refundedOrder())
      .mockResolvedValueOnce({ ...refundedOrder(), refund_amount: 200_000 })

    const wrapper = mountDetail()
    await flushPromises()

    expect(wrapper.text()).toContain('Saldo setelah refund')
    expect(wrapper.text()).toContain('Dana dikembalikan (refund selesai)')
    expect(wrapper.text()).toContain('175.000')

    await vi.advanceTimersByTimeAsync(61_000)
    await flushPromises()
    expect(wrapper.text()).toContain('Data mungkin sudah berubah')
    expect(wrapper.get('fieldset').attributes('disabled')).toBeDefined()

    await wrapper.get('button[aria-label="Muat ulang detail pesanan"]').trigger('click')
    await flushPromises()

    expect(mocks.getOrderById).toHaveBeenCalledTimes(2)
    expect(wrapper.text()).not.toContain('Data mungkin sudah berubah')
    expect(wrapper.text()).toContain('200.000')
    expect(wrapper.get('fieldset').attributes('disabled')).toBeUndefined()
    wrapper.unmount()
  })

  it('mempertahankan snapshot dan mengunci aksi bila refresh gagal', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2027-01-02T10:00:00.000Z'))
    mocks.getOrderById
      .mockResolvedValueOnce(partialOrder())
      .mockRejectedValueOnce(new Error('Koneksi terputus'))

    const wrapper = mountDetail()
    await flushPromises()
    await vi.advanceTimersByTimeAsync(61_000)
    await flushPromises()

    await wrapper.get('button[aria-label="Muat ulang detail pesanan"]').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('Terima pelunasan')
    expect(wrapper.text()).toContain('Koneksi terputus')
    expect(wrapper.get('fieldset').attributes('disabled')).toBeDefined()
    wrapper.unmount()
  })

  it('meminta konfirmasi sebelum refresh membuang perubahan formulir', async () => {
    mocks.getOrderById.mockResolvedValue(pendingOrder())
    const confirm = vi.fn().mockReturnValue(false)
    vi.stubGlobal('confirm', confirm)
    const wrapper = mountDetail()
    await flushPromises()
    const address = wrapper.find('input')
    await address.setValue('Alamat yang belum disimpan')

    await wrapper.get('button[aria-label="Muat ulang detail pesanan"]').trigger('click')
    await flushPromises()

    expect(confirm).toHaveBeenCalledOnce()
    expect(mocks.getOrderById).toHaveBeenCalledOnce()
    expect((address.element as HTMLInputElement).value).toBe('Alamat yang belum disimpan')

    confirm.mockReturnValue(true)
    await wrapper.get('button[aria-label="Muat ulang detail pesanan"]').trigger('click')
    await flushPromises()

    expect(mocks.getOrderById).toHaveBeenCalledTimes(2)
    expect((wrapper.find('input').element as HTMLInputElement).value).toBe('Alamat lama')
    vi.unstubAllGlobals()
    wrapper.unmount()
  })
})
