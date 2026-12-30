export interface PostTopicOption {
  value: string
  label: string
  description: string
}

export interface PostCtaOption {
  value: string
  label: string
  needsUrl: boolean
}

// Enum resmi Local Posts API v4. ALERT tidak dipakai karena khusus COVID-19.
export const POST_TOPIC_TYPES: PostTopicOption[] = [
  { value: 'STANDARD', label: 'Standar', description: 'Info umum, promo singkat, atau pengumuman.' },
  { value: 'EVENT', label: 'Event', description: 'Acara dengan judul dan jadwal mulai–selesai.' },
  { value: 'OFFER', label: 'Penawaran', description: 'Diskon/kupon dengan masa berlaku dan tautan penukaran.' },
]

export const POST_CTA_TYPES: PostCtaOption[] = [
  { value: 'SHOP', label: 'Belanja', needsUrl: true },
  { value: 'ORDER', label: 'Pesan', needsUrl: true },
  { value: 'LEARN_MORE', label: 'Pelajari Lebih Lanjut', needsUrl: true },
  { value: 'SIGN_UP', label: 'Daftar', needsUrl: true },
  { value: 'BOOK', label: 'Booking', needsUrl: true },
  { value: 'CALL', label: 'Telepon', needsUrl: false },
]

export const POST_STATES = [
  { value: 'LIVE', label: 'Tayang' },
  { value: 'PROCESSING', label: 'Diproses' },
  { value: 'REJECTED', label: 'Ditolak' },
]

export const POST_SORTS = [
  { value: 'newest', label: 'Terbaru' },
  { value: 'oldest', label: 'Terlama' },
  { value: 'event', label: 'Jadwal Event' },
]

export const POST_PAGE_SIZES = [9, 12, 24]
export const POST_SUMMARY_MAX = 1500

export interface PostFilters {
  q: string
  state: string
  topicType: string
  sort: string
  pageSize: number
}

export function buildPostQuery(filters: PostFilters, page: number, refresh = false): string {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('pageSize', String(filters.pageSize))
  params.set('sort', filters.sort || 'newest')
  if (filters.q.trim()) params.set('q', filters.q.trim())
  if (filters.state) params.set('state', filters.state)
  if (filters.topicType) params.set('topicType', filters.topicType)
  if (refresh) params.set('refresh', '1')
  return params.toString()
}

export interface PostSchedule {
  startDate?: { year?: number; month?: number; day?: number }
  startTime?: { hours?: number; minutes?: number }
  endDate?: { year?: number; month?: number; day?: number }
  endTime?: { hours?: number; minutes?: number }
}

export interface PostEvent {
  title?: string
  schedule?: PostSchedule
}

export function topicLabel(value?: string | null): string {
  return POST_TOPIC_TYPES.find(option => option.value === value)?.label || 'Standar'
}

export function ctaLabel(value?: string | null): string {
  return POST_CTA_TYPES.find(option => option.value === value)?.label || 'Tanpa tombol'
}

export function ctaNeedsUrl(value?: string | null): boolean {
  return POST_CTA_TYPES.find(option => option.value === value)?.needsUrl ?? false
}

export function postStateLabel(value?: string | null): string {
  return POST_STATES.find(option => option.value === value)?.label || 'Tidak diketahui'
}

export function postStateTone(value?: string | null): 'success' | 'warning' | 'danger' | 'neutral' {
  if (value === 'LIVE') return 'success'
  if (value === 'PROCESSING') return 'warning'
  if (value === 'REJECTED') return 'danger'
  return 'neutral'
}

const pad = (value: number) => String(value).padStart(2, '0')

export function toScheduleDate(schedule?: PostSchedule) {
  if (!schedule) return null
  const { startDate, startTime, endDate, endTime } = schedule
  if (!startDate?.year) return null
  const start = new Date(
    startDate.year,
    (startDate.month || 1) - 1,
    startDate.day || 1,
    startTime?.hours || 0,
    startTime?.minutes || 0
  )
  const end = endDate?.year
    ? new Date(endDate.year, (endDate.month || 1) - 1, endDate.day || 1, endTime?.hours || 0, endTime?.minutes || 0)
    : null
  return { start, end }
}

export function formatPostSchedule(event?: PostEvent): string {
  const range = toScheduleDate(event?.schedule)
  if (!range) return ''
  const date = (value: Date) =>
    value.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
  const time = (value: Date) =>
    value.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })

  if (!range.end) return `${date(range.start)} · ${time(range.start)}`
  const sameDay = range.start.toDateString() === range.end.toDateString()
  return sameDay
    ? `${date(range.start)} · ${time(range.start)}–${time(range.end)}`
    : `${date(range.start)} ${time(range.start)} – ${date(range.end)} ${time(range.end)}`
}

/** Ubah jadwal Google menjadi nilai input `datetime-local`. */
export function toDateTimeLocal(date?: { year?: number; month?: number; day?: number }, time?: { hours?: number; minutes?: number }): string {
  if (!date?.year) return ''
  return `${date.year}-${pad(date.month || 1)}-${pad(date.day || 1)}T${pad(time?.hours || 0)}:${pad(time?.minutes || 0)}`
}

export function formatPostDate(value?: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime()) || date.getUTCFullYear() <= 1970) return '—'
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function postThumbnail(post: { media?: { googleUrl?: string; thumbnailUrl?: string; sourceUrl?: string }[] }): string {
  const media = post.media?.[0]
  return media?.googleUrl || media?.thumbnailUrl || media?.sourceUrl || ''
}

export interface PostFormInput {
  summary: string
  topicType: string
  ctaType: string
  ctaUrl: string
  eventTitle: string
  eventStart: string
  eventEnd: string
  offerRedeemUrl: string
  hasPhoto: boolean
}

export function validatePost(input: PostFormInput): { errors: string[]; warnings: string[] } {
  const errors: string[] = []
  const warnings: string[] = []
  const summary = input.summary.trim()

  if (!summary) errors.push('Deskripsi postingan wajib diisi')
  else if (summary.length > POST_SUMMARY_MAX) errors.push(`Deskripsi maksimal ${POST_SUMMARY_MAX} karakter`)

  if (input.topicType !== 'OFFER' && ctaNeedsUrl(input.ctaType)) {
    if (!/^https?:\/\//i.test(input.ctaUrl.trim())) {
      errors.push('URL tombol CTA harus diawali http:// atau https://')
    }
  }

  if (input.topicType === 'EVENT' || input.topicType === 'OFFER') {
    if (!input.eventTitle.trim()) errors.push('Judul event wajib diisi')
    if (!input.eventStart || !input.eventEnd) {
      errors.push('Jadwal mulai dan selesai wajib diisi')
    } else if (new Date(input.eventEnd) <= new Date(input.eventStart)) {
      errors.push('Waktu selesai harus setelah waktu mulai')
    }
  }

  if (input.topicType === 'OFFER' && input.offerRedeemUrl.trim() && !/^https?:\/\//i.test(input.offerRedeemUrl.trim())) {
    errors.push('URL penukaran harus diawali http:// atau https://')
  }

  if (!input.hasPhoto) warnings.push('Tambahkan foto agar postingan lebih menarik di Google Maps')
  if (summary && summary.length < 40) warnings.push('Deskripsi sangat pendek; Google menyarankan 150–1.500 karakter')

  return { errors, warnings }
}
