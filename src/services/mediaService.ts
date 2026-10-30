import { apiFetch, apiJson } from '@/lib/apiFetch'

export interface MediaItem {
  id: number
  filename: string
  originalName: string
  mimeType: string
  size: number
  path: string
  alt: string | null
  uploadedById: number | null
  createdAt: string
  updatedAt: string
  uploader?: { id: number; name: string } | null
}

export interface MediaListResponse {
  media: MediaItem[]
  pagination: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

export const mediaService = {
  async getAll(params: { page?: number; limit?: number; mimeType?: string } = {}) {
    const query = new URLSearchParams()
    if (params.page) query.set('page', params.page.toString())
    if (params.limit) query.set('limit', params.limit.toString())
    if (params.mimeType) query.set('mimeType', params.mimeType)
    const qs = query.toString()
    const res = await apiJson(`/media${qs ? `?${qs}` : ''}`)
    const data = await res.json()
    if (!data.status) throw new Error(data.message)
    return data.data as MediaListResponse
  },

  async upload(file: File, alt?: string) {
    const formData = new FormData()
    formData.append('file', file)
    if (alt) formData.append('alt', alt)
    const res = await apiFetch('/media', { method: 'POST', body: formData })
    const data = await res.json()
    if (!data.status) throw new Error(data.message)
    return data.data as MediaItem
  },

  async update(id: number, data: { alt?: string }) {
    const res = await apiJson(`/media/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
    const result = await res.json()
    if (!result.status) throw new Error(result.message)
    return result.data as MediaItem
  },

  async remove(id: number) {
    const res = await apiJson(`/media/${id}`, { method: 'DELETE' })
    const data = await res.json()
    if (!data.status) throw new Error(data.message)
  },
}
