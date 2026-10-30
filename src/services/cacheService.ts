import { apiJson } from '@/lib/apiFetch'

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
}

export interface SetKeyRequest {
  key: string
  value: any
  ttl?: number
}

export interface SetExpiryRequest {
  ttl?: number
  ttlMs?: number
}

export const cacheService = {
  async listKeys(pattern = '*', limit = 100): Promise<CacheKeysResponse> {
    const res = await apiJson(`/cache/keys?pattern=${encodeURIComponent(pattern)}&limit=${limit}`)
    const data = await res.json()
    if (!data.status) throw new Error(data.message)
    return data.data
  },

  async getKey(key: string): Promise<CacheKey> {
    const res = await apiJson(`/cache/keys/${encodeURIComponent(key)}`)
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

  async deleteKey(key: string): Promise<{ deleted: boolean }> {
    const res = await apiJson(`/cache/keys/${encodeURIComponent(key)}`, {
      method: 'DELETE'
    })
    const data = await res.json()
    if (!data.status) throw new Error(data.message)
    return data.data
  },

  async flushAll(): Promise<{ flushed: boolean }> {
    const res = await apiJson('/cache/flush', {
      method: 'DELETE'
    })
    const data = await res.json()
    if (!data.status) throw new Error(data.message)
    return data.data
  },

  async getStats(): Promise<CacheStats> {
    const res = await apiJson('/cache/stats')
    const data = await res.json()
    if (!data.status) throw new Error(data.message)
    return data.data
  },

  async getKeyTTL(key: string): Promise<{ key: string; ttl: number }> {
    const res = await apiJson(`/cache/keys/${encodeURIComponent(key)}/ttl`)
    const data = await res.json()
    if (!data.status) throw new Error(data.message)
    return data.data
  },

  async setKeyExpiry(key: string, payload: SetExpiryRequest): Promise<{ key: string; expired: boolean; ttl?: number; ttlMs?: number }> {
    const res = await apiJson(`/cache/keys/${encodeURIComponent(key)}/expire`, {
      method: 'POST',
      body: JSON.stringify(payload)
    })
    const data = await res.json()
    if (!data.status) throw new Error(data.message)
    return data.data
  }
}