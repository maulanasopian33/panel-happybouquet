export interface MediaCategoryOption {
  value: string
  label: string
}

// Enum resmi Google My Business Media API v4. LOGO sengaja tidak dipakai
// karena deprecated dan otomatis dipetakan ke PROFILE oleh Google.
export const MEDIA_CATEGORIES: MediaCategoryOption[] = [
  { value: 'COVER', label: 'Cover' },
  { value: 'PROFILE', label: 'Profil' },
  { value: 'EXTERIOR', label: 'Eksterior' },
  { value: 'INTERIOR', label: 'Interior' },
  { value: 'PRODUCT', label: 'Produk' },
  { value: 'AT_WORK', label: 'Aktivitas Kerja' },
  { value: 'FOOD_AND_DRINK', label: 'Makanan & Minuman' },
  { value: 'MENU', label: 'Menu' },
  { value: 'COMMON_AREA', label: 'Area Umum' },
  { value: 'ROOMS', label: 'Ruangan' },
  { value: 'TEAMS', label: 'Tim' },
  { value: 'ADDITIONAL', label: 'Lainnya' },
]

export const EDITABLE_CATEGORIES = MEDIA_CATEGORIES.filter(
  category => category.value !== 'COVER' && category.value !== 'PROFILE'
)

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Terbaru' },
  { value: 'oldest', label: 'Terlama' },
  { value: 'views', label: 'Paling Banyak Dilihat' },
  { value: 'category', label: 'Kategori' },
]

export const PAGE_SIZES = [12, 24, 48]

export const MAX_FILE_BYTES = 2 * 1024 * 1024
export const MIN_FILE_BYTES = 10 * 1024
export const MIN_SHORT_EDGE = 250
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const SPECIAL_CATEGORIES = ['COVER', 'PROFILE']

export function categoryLabel(value?: string | null): string {
  if (!value) return 'Tanpa kategori'
  return MEDIA_CATEGORIES.find(category => category.value === value)?.label || value
}

export interface MediaFilters {
  q: string
  category: string
  source: string
  sort: string
  pageSize: number
}

export function buildMediaQuery(filters: MediaFilters, page: number, refresh = false): string {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('pageSize', String(filters.pageSize))
  params.set('sort', filters.sort || 'newest')
  if (filters.q.trim()) params.set('q', filters.q.trim())
  if (filters.category) params.set('category', filters.category)
  if (filters.source) params.set('source', filters.source)
  if (refresh) params.set('refresh', '1')
  return params.toString()
}

export interface PhotoValidationInput {
  type?: string
  size?: number
  width?: number | null
  height?: number | null
  category?: string
}

export function validatePhoto(input: PhotoValidationInput): { errors: string[]; warnings: string[] } {
  const errors: string[] = []
  const warnings: string[] = []
  const isSpecial = SPECIAL_CATEGORIES.includes(input.category || '')

  if (input.type && !ALLOWED_TYPES.includes(input.type)) {
    errors.push('Format harus JPG, PNG, atau WebP')
  }
  if (typeof input.size === 'number') {
    if (input.size > MAX_FILE_BYTES) errors.push('Ukuran file maksimal 2 MB')
    if (!isSpecial && input.size < MIN_FILE_BYTES) errors.push('Ukuran file minimal 10 KB')
  }

  if (!isSpecial && input.width && input.height) {
    if (Math.min(input.width, input.height) < MIN_SHORT_EDGE) {
      errors.push(`Sisi terpendek minimal ${MIN_SHORT_EDGE} px`)
    }
    const ratio = input.width / input.height
    if (Math.abs(ratio - 4 / 3) > 0.15) {
      warnings.push('Rasio 4:3 disarankan agar foto tampil optimal di Google')
    }
  }

  return { errors, warnings }
}

export function mediaSource(item: { attribution?: unknown }): 'customer' | 'owner' {
  return item.attribution ? 'customer' : 'owner'
}

export function mediaViews(item: { insights?: { viewCount?: string | number } }): number {
  return Number(item.insights?.viewCount) || 0
}

export function formatCompactNumber(value?: number | string | null): string {
  const number = Number(value) || 0
  return new Intl.NumberFormat('id-ID', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(number)
}

export function formatBytes(bytes?: number | null): string {
  const value = Number(bytes) || 0
  if (value < 1024) return `${value} B`
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`
  return `${(value / (1024 * 1024)).toFixed(1)} MB`
}

export function formatMediaDate(value?: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime()) || date.getUTCFullYear() <= 1970) return '—'
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function mediaDimensions(item: {
  dimensions?: { widthPixels?: number; heightPixels?: number }
}): string {
  const width = item.dimensions?.widthPixels
  const height = item.dimensions?.heightPixels
  return width && height ? `${width} × ${height} px` : '—'
}
