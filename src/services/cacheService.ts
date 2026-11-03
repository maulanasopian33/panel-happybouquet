import { apiJson } from '@/lib/apiFetch'

export type CacheSource = 'local' | 'upstash'

export interface CacheKey {
  key: string
  value: any
  ttl: number
}

export interface CacheKeysResponse {
  keys: string[]
  cursor: number
  count: number
  totalScanned: number
}

export interface CacheStats {
  memory: {
    used: string
    peak: string
    rss: string
  }
  clients: {
    connected: number
    blocked: number
  }
  keyspace: Record<string, { keys: number; expires: number }>
  uptime: number
  version: string
  source?: CacheSource
  upstashConfigured?: boolean
}

export interface SetKeyRequest {
  key: string
  value: any
  ttl?: number
  source?: CacheSource
}

export interface SetExpiryRequest {
  ttl?: number
  ttlMs?: number
  source?: CacheSource
}

const withSource = (path: string, source?: CacheSource) =>
  source ? `${path}${path.includes('?') ? '&' : '?'}source=${source}` : path

export const cacheService = {
  async listKeys(pattern = '*', limit = 100, source?: CacheSource): Promise<CacheKeysResponse> {
    const res = await apiJson(withSource(`/cache/keys?pattern=${encodeURIComponent(pattern)}&limit=${limit}`, source))
    const data = await res.json()
    if (!data.status) throw new Error(data.message)
    return data.data
  },

  async getKey(key: string, source?: CacheSource): Promise<CacheKey> {
    const res = await apiJson(withSource(`/cache/keys/${encodeURIComponent(key)}`, source))
    const data = await res.json()
    if (!data.status) throw new Error(data.message)
    return data.data
  },

  async setKey(payload: SetKeyRequest): Promise<{ key: string; ttl: number }> {
    const res = await apiJson('/cache/keys', {
      method: 'POST',
      body: JSON.stringify(payload)
    })
    const data = await res.json()
    if (!data.status) throw new Error(data.message)
    return data.data
  },

  async deleteKey(key: string, source?: CacheSource): Promise<{ deleted: boolean }> {
    const res = await apiJson(withSource(`/cache/keys/${encodeURIComponent(key)}`, source), {
      method: 'DELETE'
    })
    const data = await res.json()
    if (!data.status) throw new Error(data.message)
    return data.data
  },

  async flushAll(source?: CacheSource): Promise<{ flushed: boolean }> {
    const res = await apiJson(withSource('/cache/flush', source), {
      method: 'DELETE'
    })
    const data = await res.json()
    if (!data.status) throw new Error(data.message)
    return data.data
  },

  async getStats(source?: CacheSource): Promise<CacheStats> {
    const res = await apiJson(withSource('/cache/stats', source))
    const data = await res.json()
    if (!data.status) throw new Error(data.message)
    return data.data
  },

  async getKeyTTL(key: string, source?: CacheSource): Promise<{ key: string; ttl: number }> {
    const res = await apiJson(withSource(`/cache/keys/${encodeURIComponent(key)}/ttl`, source))
    const data = await res.json()
    if (!data.status) throw new Error(data.message)
    return data.data
  },

  async setKeyExpiry(
    key: string,
    payload: SetExpiryRequest,
    source?: CacheSource
  ): Promise<{ key: string; expired: boolean; ttl?: number; ttlMs?: number }> {
    const res = await apiJson(`/cache/keys/${encodeURIComponent(key)}/expire`, {
      method: 'POST',
      body: JSON.stringify({ ...payload, source })
    })
    const data = await res.json()
    if (!data.status) throw new Error(data.message)
    return data.data
  }
}
