const API_URL = import.meta.env.VITE_API_URL || '/api'

export function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const options: RequestInit = { ...(init ?? {}) }
  const headers = new Headers(options.headers ?? {})
  if (!headers.has('X-Requested-With')) {
    headers.set('X-Requested-With', 'XMLHttpRequest')
  }
  options.headers = headers
  // Cookie httpOnly dikirim bersama request (same-origin via proxy Vite di dev,
  // same-origin di prod) — proteksi CSRF backend hanya butuh header X-Requested-With.
  options.credentials = options.credentials ?? 'include'
  return fetch(`${API_URL}${path}`, options)
}

export function apiJson(path: string, init?: RequestInit): Promise<Response> {
  const headers = new Headers(init?.headers ?? {})
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  return apiFetch(path, { ...init, headers })
}
