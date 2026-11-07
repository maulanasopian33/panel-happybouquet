import {
  buildMediaQuery,
  categoryLabel,
  EDITABLE_CATEGORIES,
  formatBytes,
  formatMediaDate,
  mediaDimensions,
  mediaSource,
  mediaViews,
  validatePhoto,
} from '@/lib/googleBusinessPhoto'

describe('googleBusinessPhoto — query', () => {
  test('menyusun query default dan melewati filter kosong', () => {
    const qs = buildMediaQuery({ q: '  ', category: '', source: '', sort: 'newest', pageSize: 24 }, 2)
    expect(qs).toBe('page=2&pageSize=24&sort=newest')
  })

  test('menyertakan filter, pencarian, dan refresh', () => {
    const qs = buildMediaQuery(
      { q: ' mawar ', category: 'PRODUCT', source: 'customer', sort: 'views', pageSize: 12 },
      3,
      true
    )
    const params = new URLSearchParams(qs)
    expect(params.get('q')).toBe('mawar')
    expect(params.get('category')).toBe('PRODUCT')
    expect(params.get('source')).toBe('customer')
    expect(params.get('sort')).toBe('views')
    expect(params.get('pageSize')).toBe('12')
    expect(params.get('page')).toBe('3')
    expect(params.get('refresh')).toBe('1')
  })
})

describe('googleBusinessPhoto — validasi', () => {
  test('foto produk valid', () => {
    const result = validatePhoto({
      type: 'image/jpeg',
      size: 200 * 1024,
      width: 1200,
      height: 900,
      category: 'PRODUCT',
    })
    expect(result.errors).toEqual([])
  })

  test('menolak format dan ukuran di luar batas', () => {
    const result = validatePhoto({ type: 'image/gif', size: 3 * 1024 * 1024, category: 'PRODUCT' })
    expect(result.errors).toContain('Format harus JPG, PNG, atau WebP')
    expect(result.errors).toContain('Ukuran file maksimal 2 MB')
  })

  test('menolak foto non-cover yang terlalu kecil / pendek', () => {
    const result = validatePhoto({
      type: 'image/png',
      size: 5 * 1024,
      width: 200,
      height: 200,
      category: 'INTERIOR',
    })
    expect(result.errors).toContain('Ukuran file minimal 10 KB')
    expect(result.errors).toContain('Sisi terpendek minimal 250 px')
  })

  test('cover/profil dikecualikan dari batas minimum', () => {
    const result = validatePhoto({
      type: 'image/png',
      size: 5 * 1024,
      width: 100,
      height: 100,
      category: 'PROFILE',
    })
    expect(result.errors).toEqual([])
  })

  test('memberi peringatan rasio bukan 4:3', () => {
    const result = validatePhoto({
      type: 'image/jpeg',
      size: 200 * 1024,
      width: 1000,
      height: 1000,
      category: 'PRODUCT',
    })
    expect(result.warnings.length).toBe(1)
    expect(result.warnings[0]).toContain('4:3')
  })

  test('mode URL tanpa metadata tidak menghasilkan error', () => {
    expect(validatePhoto({ category: 'EXTERIOR' })).toEqual({ errors: [], warnings: [] })
  })
})

describe('googleBusinessPhoto — label & format', () => {
  test('label kategori resmi dan fallback', () => {
    expect(categoryLabel('FOOD_AND_DRINK')).toBe('Makanan & Minuman')
    expect(categoryLabel('TEAMS')).toBe('Tim')
    expect(categoryLabel('LAIN')).toBe('LAIN')
    expect(categoryLabel()).toBe('Tanpa kategori')
  })

  test('cover & profil tidak bisa diedit kategorinya', () => {
    const values = EDITABLE_CATEGORIES.map(category => category.value)
    expect(values).not.toContain('COVER')
    expect(values).not.toContain('PROFILE')
    expect(values).toContain('PRODUCT')
  })

  test('sumber dan jumlah tayangan', () => {
    expect(mediaSource({ attribution: { profileName: 'Budi' } })).toBe('customer')
    expect(mediaSource({})).toBe('owner')
    expect(mediaViews({ insights: { viewCount: '1200' } })).toBe(1200)
    expect(mediaViews({})).toBe(0)
  })

  test('format tanggal, byte, dan dimensi', () => {
    expect(formatMediaDate('1970-01-01T00:00:00Z')).toBe('—')
    expect(formatMediaDate()).toBe('—')
    expect(formatMediaDate('2026-02-01T00:00:00Z')).not.toBe('—')
    expect(formatBytes(2048)).toBe('2.0 KB')
    expect(mediaDimensions({ dimensions: { widthPixels: 800, heightPixels: 600 } })).toBe('800 × 600 px')
    expect(mediaDimensions({})).toBe('—')
  })
})
