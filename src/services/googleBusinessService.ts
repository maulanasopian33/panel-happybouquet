import { apiJson } from '@/lib/apiFetch'

const BASE = '/google-business'

async function handleResponse(res: Response) {
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Request gagal' }))
    throw new Error(err.message || `HTTP ${res.status}`)
  }
  const json = await res.json()
  return json.data ?? json
}

export const googleBusinessService = {
  // Auth
  getStatus: () => apiJson(`${BASE}/status`).then(handleResponse),
  getConnectUrl: () => apiJson(`${BASE}/connect`).then(handleResponse),
  handleCallback: (code: string) =>
    apiJson(`${BASE}/callback?code=${encodeURIComponent(code)}`, { method: 'GET' }).then(handleResponse),
  disconnect: () => apiJson(`${BASE}/disconnect`, { method: 'POST' }).then(handleResponse),

  // Accounts & Locations
  listAccounts: () => apiJson(`${BASE}/accounts`).then(handleResponse),
  listLocations: (accountName?: string) => {
    const q = accountName ? `?accountName=${encodeURIComponent(accountName)}` : ''
    return apiJson(`${BASE}/locations${q}`).then(handleResponse)
  },
  getLocationDetail: (locationName: string) =>
    apiJson(`${BASE}/locations/${encodeURIComponent(locationName)}/detail`).then(handleResponse),
  updateLocation: (locationName: string, data: { title?: string; phone?: string; website?: string }) =>
    apiJson(`${BASE}/locations/${encodeURIComponent(locationName)}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }).then(handleResponse),
  updateHours: (locationName: string, days: string[], openTime: string, closeTime: string) =>
    apiJson(`${BASE}/locations/${encodeURIComponent(locationName)}/hours`, {
      method: 'PATCH',
      body: JSON.stringify({ days, openTime, closeTime }),
    }).then(handleResponse),

  // Reviews
  listReviews: (locationV4Name: string) =>
    apiJson(`${BASE}/locations/${encodeURIComponent(locationV4Name)}/reviews`).then(handleResponse),
  replyReview: (reviewName: string, comment: string) =>
    apiJson(`${BASE}/reviews/${encodeURIComponent(reviewName)}/reply`, {
      method: 'PUT',
      body: JSON.stringify({ comment }),
    }).then(handleResponse),
  deleteReply: (reviewName: string) =>
    apiJson(`${BASE}/reviews/${encodeURIComponent(reviewName)}/reply`, { method: 'DELETE' }).then(handleResponse),

  // Posts
  listPosts: (locationV4Name: string) =>
    apiJson(`${BASE}/locations/${encodeURIComponent(locationV4Name)}/posts`).then(handleResponse),
  createPost: (locationV4Name: string, data: { summary: string; ctaType?: string; ctaUrl?: string }) =>
    apiJson(`${BASE}/locations/${encodeURIComponent(locationV4Name)}/posts`, {
      method: 'POST',
      body: JSON.stringify(data),
    }).then(handleResponse),
  deletePost: (postName: string) =>
    apiJson(`${BASE}/posts/${encodeURIComponent(postName)}`, { method: 'DELETE' }).then(handleResponse),

  // Media
  listMedia: (locationV4Name: string) =>
    apiJson(`${BASE}/locations/${encodeURIComponent(locationV4Name)}/media`).then(handleResponse),
  uploadPhoto: (locationV4Name: string, photoUrl: string, category = 'ADDITIONAL') =>
    apiJson(`${BASE}/locations/${encodeURIComponent(locationV4Name)}/media`, {
      method: 'POST',
      body: JSON.stringify({ photoUrl, category }),
    }).then(handleResponse),
  deleteMedia: (mediaName: string) =>
    apiJson(`${BASE}/media/${encodeURIComponent(mediaName)}`, { method: 'DELETE' }).then(handleResponse),

  // Performance
  fetchPerformance: (locationName: string, days = 30) =>
    apiJson(`${BASE}/locations/${encodeURIComponent(locationName)}/performance?days=${days}`).then(handleResponse),

  // Quota
  getQuota: () => apiJson(`${BASE}/quota`).then(handleResponse),
  resetQuota: () => apiJson(`${BASE}/quota/reset`, { method: 'POST' }).then(handleResponse),

  // Products CRUD
  listProducts: (params?: { page?: number; limit?: number; category?: string; is_active?: string; is_posted?: string; search?: string }) => {
    const q = new URLSearchParams()
    if (params?.page) q.set('page', String(params.page))
    if (params?.limit) q.set('limit', String(params.limit))
    if (params?.category) q.set('category', params.category)
    if (params?.is_active) q.set('is_active', params.is_active)
    if (params?.is_posted) q.set('is_posted', params.is_posted)
    if (params?.search) q.set('search', params.search)
    const qs = q.toString()
    return apiJson(`${BASE}/products${qs ? '?' + qs : ''}`).then(handleResponse)
  },
  getProduct: (id: number) => apiJson(`${BASE}/products/${id}`).then(handleResponse),
  createProduct: (data: any) => apiJson(`${BASE}/products`, { method: 'POST', body: JSON.stringify(data) }).then(handleResponse),
  updateProduct: (id: number, data: any) => apiJson(`${BASE}/products/${id}`, { method: 'PUT', body: JSON.stringify(data) }).then(handleResponse),
  deleteProduct: (id: number) => apiJson(`${BASE}/products/${id}`, { method: 'DELETE' }).then(handleResponse),
  promoteProduct: (id: number, locationV4Name: string) =>
    apiJson(`${BASE}/products/${id}/promote`, { method: 'POST', body: JSON.stringify({ locationV4Name }) }).then(handleResponse),
  unpromoteProduct: (id: number) => apiJson(`${BASE}/products/${id}/unpromote`, { method: 'POST' }).then(handleResponse),
  getProductCategories: () => apiJson(`${BASE}/products/categories`).then(handleResponse),
}
