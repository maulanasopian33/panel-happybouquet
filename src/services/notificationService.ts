import { apiJson } from '@/lib/apiFetch'

const ENDPOINT = '/notifications'

export const notificationService = {
  async list({ page, limit }: { page: number; limit: number }): Promise<any> {
    try {
      const response = await apiJson(`${ENDPOINT}?page=${page}&limit=${limit}`)
      const data = await response.json()
      if (!data.status) {
        throw new Error(data.message || 'Failed to fetch notifications')
      }
      return data.data
    } catch (error) {
      console.error('Get notifications error:', error)
      throw error
    }
  },
}
