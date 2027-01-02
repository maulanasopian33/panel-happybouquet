export interface FaqItem {
  q: string
  a: string
}

export interface PolicySection {
  title: string
  content: string
}

export interface AboutBrandStory {
  title: string
  subtitle: string
  story_p1: string
  story_p2: string
  years_experience: string
  image_url: string
  image_alt: string
  cta_text: string
  cta_target: string
  values_title: string
  values_description: string
  [key: string]: unknown
}

export interface AboutValue {
  title: string
  desc: string
  icon?: string
  [key: string]: unknown
}

const aboutCtaTargets = ['/products', '/faq', '/links']

export function isAboutCtaTarget(value: string): boolean {
  return aboutCtaTargets.includes(value)
}

export function isAboutMediaPath(value: string): boolean {
  const path = value.startsWith('/') ? value.slice(1) : value
  return /^public\/uploads\/[A-Za-z0-9._/-]+$/.test(path) &&
    !path.split('/').some((segment) => !segment || segment === '.' || segment === '..')
}

export function parseAboutBrandStory(value: string | undefined, fallback: AboutBrandStory): AboutBrandStory {
  if (!value) return { ...fallback }

  let parsed: unknown
  try {
    parsed = JSON.parse(value)
  } catch {
    return { ...fallback, story_p1: value }
  }
  if (typeof parsed === 'string') return { ...fallback, story_p1: parsed }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { ...fallback }

  const content = { ...fallback, ...parsed } as AboutBrandStory
  for (const key of [
    'title', 'subtitle', 'story_p1', 'story_p2', 'years_experience', 'image_url',
    'image_alt', 'cta_text', 'cta_target', 'values_title', 'values_description',
  ] as const) {
    if (typeof content[key] !== 'string') content[key] = fallback[key]
  }
  if (!isAboutCtaTarget(content.cta_target)) content.cta_target = fallback.cta_target
  return content
}

export function parseAboutValues(value?: string): AboutValue[] {
  if (!value) return []
  try {
    const parsed: unknown = JSON.parse(value)
    if (!Array.isArray(parsed)) return []
    return parsed.map((item) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        return { title: '', desc: '', legacy_value: item }
      }
      const { icon, ...rest } = item as Record<string, unknown>
      return {
        ...rest,
        title: typeof rest.title === 'string' ? rest.title : '',
        desc: typeof rest.desc === 'string' ? rest.desc : '',
        ...(typeof icon === 'string' ? { icon } : {}),
      } as AboutValue
    })
  } catch {
    return []
  }
}

const defaultFaqs: FaqItem[] = [
  {
    q: 'Kapan pesanan saya bisa dikirim?',
    a: 'Pilih jadwal mulai besok. Untuk produk pre-order, waktu persiapan mengikuti keterangan produk. Admin akan mengonfirmasi slot melalui WhatsApp.',
  },
  {
    q: 'Apakah saya boleh menambahkan kartu ucapan?',
    a: 'Ya. Tulis pesan di halaman produk. Kartu ucapan dan segel emas sudah termasuk dalam pesanan.',
  },
]

const defaultPrivacySections: PolicySection[] = [
  {
    title: '1. Informasi yang Kami Kumpulkan',
    content:
      'Kami mengumpulkan informasi yang Anda berikan langsung kepada kami saat melakukan pemesanan, membuat akun, atau menghubungi tim layanan kami. Hal ini termasuk:\n\n• Identitas Dasar: Nama, alamat email, dan nomor telepon.\n• Pengiriman: Alamat tujuan dan detail penerima kebahagiaan Anda.\n• Transaksi: Riwayat pembelian dan pilihan bunga favorit Anda.',
  },
  {
    title: '2. Penggunaan Data Anda',
    content:
      'Data Anda digunakan semata-mata untuk memberikan layanan terbaik, termasuk:\n\n• Memproses pengiriman buket bunga tepat waktu.\n• Mengirimkan update pelacakan pesanan secara real-time.\n• Memberikan rekomendasi bunga berdasarkan preferensi Anda melalui program loyalitas.',
  },
  {
    title: '3. Keamanan Informasi',
    content:
      'Kami mengimplementasikan enkripsi standar industri (SSL/TLS) untuk melindungi transmisi data sensitif Anda. HappyBouquet tidak pernah menyimpan informasi kartu kredit secara langsung. Konfirmasi pembayaran dilakukan melalui WhatsApp admin.',
  },
  {
    title: '4. Berbagi Informasi dengan Pihak Ketiga',
    content:
      'Kami hanya berbagi data Anda dengan mitra terpercaya untuk tujuan operasional, seperti:\n\n• Kurir logistik untuk pengantaran buket.\n• Mitra pembayaran untuk verifikasi transaksi.\n• Kami tidak akan pernah menjual data pribadi Anda kepada pihak iklan manapun.',
  },
]

function isFaqItem(value: unknown): value is FaqItem {
  return !!value &&
    typeof value === 'object' &&
    'q' in value &&
    typeof value.q === 'string' &&
    !!value.q.trim() &&
    'a' in value &&
    typeof value.a === 'string' &&
    !!value.a.trim()
}

function isPolicySection(value: unknown): value is { title?: string; content: string } {
  return !!value &&
    typeof value === 'object' &&
    'content' in value &&
    typeof value.content === 'string' &&
    !!value.content.trim() &&
    (!('title' in value) || typeof value.title === 'string')
}

export function parseFaqItems(value?: string): FaqItem[] {
  if (!value) return defaultFaqs.map((item) => ({ ...item }))
  try {
    const parsed: unknown = JSON.parse(value)
    return Array.isArray(parsed) ? parsed.filter(isFaqItem) : []
  } catch {
    return []
  }
}

export function parsePrivacySections(value?: string): PolicySection[] {
  return parsePolicySections(value, defaultPrivacySections)
}

export function parsePolicySections(value?: string, fallback: PolicySection[] = []): PolicySection[] {
  if (!value?.trim()) return fallback.map((section) => ({ ...section }))
  try {
    const parsed: unknown = JSON.parse(value)
    if (Array.isArray(parsed)) {
      return parsed.filter(isPolicySection).map((section) => ({ title: section.title || '', content: section.content }))
    }
    if (typeof parsed === 'string' && parsed.trim()) return [{ title: '', content: parsed }]
  } catch {
    return [{ title: '', content: value }]
  }
  return [{ title: '', content: value }]
}

export function moveItem<T>(items: T[], index: number, offset: -1 | 1): T[] {
  const target = index + offset
  if (target < 0 || target >= items.length) return items
  const reordered = [...items]
  const [item] = reordered.splice(index, 1)
  if (item !== undefined) reordered.splice(target, 0, item)
  return reordered
}
