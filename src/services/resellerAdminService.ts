import { apiJson } from '@/lib/apiFetch'

const ENDPOINT = '/admin/resellers'

export const resellerAdminService = {
  async listResellers(params?: { status?: string; tier?: string }): Promise<any> {
    const query = new URLSearchParams()
    if (params?.status) query.set('status', params.status)
    if (params?.tier) query.set('tier', params.tier)
    const qs = query.toString()
    const response = await apiJson(`${ENDPOINT}${qs ? `?${qs}` : ''}`)
    const data = await response.json()
    if (!data.status) throw new Error(data.message || 'Gagal memuat daftar reseller')
    return data.data
  },

  async getReseller(id: number): Promise<any> {
    const response = await apiJson(`${ENDPOINT}/${id}`)
    const data = await response.json()
    if (!data.status) throw new Error(data.message || 'Gagal memuat detail reseller')
    return data.data
  },

  async approve(id: number): Promise<any> {
    const response = await apiJson(`${ENDPOINT}/${id}/approve`, { method: 'PATCH' })
    const data = await response.json()
    if (!data.status) throw new Error(data.message || 'Gagal menyetujui reseller')
    return data.data
  },

  async reject(id: number, rejectionReason: string): Promise<any> {
    const response = await apiJson(`${ENDPOINT}/${id}/reject`, {
      method: 'PATCH',
      body: JSON.stringify({ rejection_reason: rejectionReason }),
    })
    const data = await response.json()
    if (!data.status) throw new Error(data.message || 'Gagal menolak reseller')
    return data.data
  },

  async suspend(id: number): Promise<any> {
    const response = await apiJson(`${ENDPOINT}/${id}/suspend`, { method: 'PATCH' })
    const data = await response.json()
    if (!data.status) throw new Error(data.message || 'Gagal menangguhkan reseller')
    return data.data
  },

  async changeTier(id: number, tier: string): Promise<any> {
    const response = await apiJson(`${ENDPOINT}/${id}/tier`, {
      method: 'PATCH',
      body: JSON.stringify({ tier }),
    })
    const data = await response.json()
    if (!data.status) throw new Error(data.message || 'Gagal mengubah tier reseller')
    return data.data
  },
}