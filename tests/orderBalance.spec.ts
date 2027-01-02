import { describe, expect, it } from 'vitest'
import { currentOutstandingBalance } from '../src/utils/orderBalance'

describe('currentOutstandingBalance', () => {
  it('menampilkan seluruh total sebagai sisa saat tagihan awal belum dibayar', () => {
    const order = {
      status: 'pending',
      payment_status: 'unpaid',
      total_price: 350_000,
      paid_amount: 0,
      amount_due_now: 150_000,
      remaining_amount: 200_000,
    }

    expect(currentOutstandingBalance(order)).toBe(350_000)
  })

  it('mengurangi pembayaran yang sudah diterima setelah DP', () => {
    expect(currentOutstandingBalance({
      status: 'in_production',
      payment_status: 'partial',
      total_price: 350_000,
      paid_amount: 150_000,
    })).toBe(200_000)
  })

  it('mengosongkan saldo order lunas, dibatalkan, atau direfund', () => {
    expect(currentOutstandingBalance({ status: 'completed', payment_status: 'paid', total_price: 350_000, paid_amount: 350_000 })).toBe(0)
    expect(currentOutstandingBalance({ status: 'cancelled', payment_status: 'unpaid', total_price: 350_000, paid_amount: 0 })).toBe(0)
    expect(currentOutstandingBalance({ status: 'cancelled', payment_status: 'refunded', total_price: 350_000, paid_amount: 0 })).toBe(0)
  })

  it('tidak menghasilkan saldo negatif atau pecahan rupiah', () => {
    expect(currentOutstandingBalance({ total_price: 10, paid_amount: 12 })).toBe(0)
    expect(currentOutstandingBalance({ total_price: 100.5, paid_amount: 40.2 })).toBe(60.3)
  })
})
