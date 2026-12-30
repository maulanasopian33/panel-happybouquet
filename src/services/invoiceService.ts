import { apiJson } from '@/lib/apiFetch'

const API_URL = import.meta.env.VITE_API_URL || '/api'
const ENDPOINT = '/invoices'

export const invoiceService = {
  async getInvoice(orderId: number | string): Promise<any> {
    try {
      const response = await apiJson(`${ENDPOINT}/${orderId}`)
      const data = await response.json()
      if (!data.status) throw new Error(data.message || 'Failed to fetch invoice')
      return data.data
    } catch (error) {
      console.error('Get invoice error:', error)
      throw error
    }
  },

  downloadUrl(orderId: number | string): string {
    return `${API_URL}${ENDPOINT}/${orderId}/download`
  },
}