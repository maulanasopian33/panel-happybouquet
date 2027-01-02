type OrderBalanceInput = {
  total_price?: number | string | null
  paid_amount?: number | string | null
  status?: string | null
  payment_status?: string | null
}

function toCents(value: number | string | null | undefined) {
  const amount = Number(value)
  return Number.isFinite(amount) ? Math.round(amount * 100) : 0
}

export function currentOutstandingBalance(order: OrderBalanceInput) {
  if (order.status === 'cancelled' || ['paid', 'refunded'].includes(order.payment_status || '')) return 0
  return Math.max(0, toCents(order.total_price) - toCents(order.paid_amount)) / 100
}
