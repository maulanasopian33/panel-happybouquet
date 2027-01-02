import { describe, expect, it } from 'vitest'
import {
  isAboutCtaTarget,
  isAboutMediaPath,
  moveItem,
  parseAboutBrandStory,
  parseAboutValues,
  parseFaqItems,
  parsePrivacySections,
  type AboutBrandStory,
} from '../src/lib/storeContent'

describe('Konten CMS FAQ dan privasi', () => {
  it('memuat FAQ bawaan sebelum disimpan dan menghormati daftar kosong tersimpan', () => {
    expect(parseFaqItems()).toHaveLength(2)
    expect(parseFaqItems('[]')).toEqual([])
    expect(parseFaqItems('[{"q":"Tanya?","a":"Jawab."}]')).toEqual([{ q: 'Tanya?', a: 'Jawab.' }])
  })

  it('mempertahankan teks kebijakan lama serta daftar bagian kosong', () => {
    expect(parsePrivacySections('Teks kebijakan lama.')).toEqual([{ title: '', content: 'Teks kebijakan lama.' }])
    expect(parsePrivacySections('[]')).toEqual([])
    expect(parsePrivacySections('[{"content":"Tanpa judul."}]')).toEqual([{ title: '', content: 'Tanpa judul.' }])
  })

  it('mengurutkan bagian tanpa operasi drag', () => {
    expect(moveItem(['pertama', 'kedua', 'ketiga'], 1, -1)).toEqual(['kedua', 'pertama', 'ketiga'])
    expect(moveItem(['pertama'], 0, -1)).toEqual(['pertama'])
  })

  it('mempertahankan cerita lama dan membatasi target serta foto Tentang Kami', () => {
    const fallback: AboutBrandStory = {
      title: '',
      subtitle: '',
      story_p1: 'Cerita default.',
      story_p2: '',
      years_experience: '',
      image_url: '',
      image_alt: '',
      cta_text: 'Lihat koleksi',
      cta_target: '/products',
      values_title: 'Nilai kami',
      values_description: '',
    }

    expect(parseAboutBrandStory('Cerita lama.', fallback).story_p1).toBe('Cerita lama.')
    expect(parseAboutBrandStory('{"story_p1":"Tersimpan","extra":"tetap"}', fallback)).toMatchObject({
      story_p1: 'Tersimpan',
      extra: 'tetap',
    })
    expect(isAboutMediaPath('/public/uploads/media/about.jpg')).toBe(true)
    expect(isAboutMediaPath('public/uploads/../private.jpg')).toBe(false)
    expect(isAboutMediaPath('https://example.com/about.jpg')).toBe(false)
    expect(isAboutCtaTarget('/products')).toBe(true)
    expect(isAboutCtaTarget('https://example.com')).toBe(false)
  })

  it('mempertahankan nilai lama yang belum lengkap agar dapat diperbaiki sebelum disimpan', () => {
    expect(parseAboutValues('[{"title":"Kualitas","desc":"Dirangkai teliti."},{"title":" ","desc":"Kosong"}]'))
      .toEqual([
        { title: 'Kualitas', desc: 'Dirangkai teliti.' },
        { title: ' ', desc: 'Kosong' },
      ])
    expect(parseAboutValues('[null]')).toEqual([{ title: '', desc: '', legacy_value: null }])
    expect(parseAboutValues('bukan-json')).toEqual([])
  })
})
