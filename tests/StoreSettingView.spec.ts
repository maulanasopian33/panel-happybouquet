import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, vi } from 'vitest'
import StoreSettingView from '../src/views/settings/StoreSettingView.vue'

const mocks = vi.hoisted(() => ({ saveSettings: vi.fn() }))

vi.mock('../src/composables/useSetting', async () => {
  const { ref } = await import('vue')
  return {
    useSetting: () => ({
      settings: ref({
        payment_methods_config: JSON.stringify([{ id: 'metode-1', name: 'Metode uji', rate: 1 }]),
        store_bank_accounts: JSON.stringify([{ bank_name: 'BCA', account_number: '0012345678', account_holder: 'Toko' }]),
        page_shipping_content: 'Informasi pengiriman.',
        page_returns_content: 'Informasi pengembalian.',
        page_terms_content: 'Informasi ketentuan.',
        policy_templates: { page_terms_content: '[{"title":"Contoh","content":"Isi contoh."}]' },
        page_privacy_content: '[]',
        policy_dates: JSON.stringify({
          shipping: '2027-01-01',
          returns: '2027-01-02',
          terms: '2027-01-03',
          privacy: '2027-01-04',
        }),
      }),
      loading: ref(false),
      saving: ref(false),
      error: ref(null),
      fetchSettings: vi.fn(),
      saveSettings: mocks.saveSettings,
    }),
  }
})

vi.mock('../src/components/SeoEditor.vue', () => ({
  default: { template: '<div />' },
}))

vi.mock('../src/components/media/MediaPicker.vue', () => ({
  default: { props: ['show'], template: '<div v-if="show" />' },
}))

describe('StoreSettingView', () => {
  beforeEach(() => {
    mocks.saveSettings.mockReset().mockResolvedValue(undefined)
  })

  it('menyediakan kategori yang jelas dan membuka isi kategori yang dipilih', async () => {
    const wrapper = mount(StoreSettingView)
    await flushPromises()

    const categoryButtons = wrapper.findAll('nav[aria-label="Kategori pengaturan"] button')
    expect(categoryButtons).toHaveLength(10)
    expect(categoryButtons[0].attributes('aria-pressed')).toBe('true')

    await categoryButtons[1].trigger('click')
    expect(categoryButtons[1].attributes('aria-pressed')).toBe('true')
    expect(wrapper.text()).toContain('Jadwal pengiriman (WIB)')
  })

  it('memisahkan editor Tentang Kami dan menyimpan cerita serta nilai saja', async () => {
    const wrapper = mount(StoreSettingView)
    await flushPromises()

    const categoryButtons = wrapper.findAll('nav[aria-label="Kategori pengaturan"] button')
    const aboutButton = categoryButtons.find((button) => button.text().includes('Tentang Kami'))!
    await aboutButton.trigger('click')

    expect(wrapper.find('[aria-labelledby="about-story-title"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Pratinjau konten')
    const addValueButton = wrapper.findAll('button').find((button) => button.text().includes('Tambah nilai'))!
    await addValueButton.trigger('click')
    await wrapper.find('input[maxlength="100"]').setValue('Ketelitian')
    await wrapper.find('textarea[maxlength="1000"]').setValue('Dirangkai dengan teliti.')

    const saveButton = wrapper.findAll('button').find((button) => button.text().trim() === 'Simpan perubahan')!
    await saveButton.trigger('click')
    await flushPromises()

    const aboutPayload = mocks.saveSettings.mock.calls.at(-1)?.[0]
    expect(Object.keys(aboutPayload).sort()).toEqual(['about_brand_story', 'about_values'])
    expect(JSON.parse(aboutPayload.about_values)).toEqual([
      { title: 'Ketelitian', desc: 'Dirangkai dengan teliti.' },
    ])
    expect(JSON.parse(aboutPayload.about_brand_story)).toMatchObject({
      story_p1: expect.any(String),
      cta_target: '/products',
    })
  })

  it('menyimpan jenis COD dan rekening nonaktif tanpa menghilangkan nol awal', async () => {
    const wrapper = mount(StoreSettingView)
    await flushPromises()
    await wrapper.get('nav select').setValue('checkout')
    await wrapper.get('[aria-label="Jenis metode pembayaran 1"]').setValue('cod')
    await wrapper.get('[aria-label="Aktifkan rekening 1"]').setValue(false)
    await wrapper.get('.settings-savebar button').trigger('click')
    await flushPromises()

    const payload = mocks.saveSettings.mock.calls.at(-1)?.[0]
    expect(JSON.parse(payload.payment_methods_config)).toMatchObject([
      { id: 'metode-1', kind: 'cod', rate: 0 },
    ])
    expect(JSON.parse(payload.store_bank_accounts)).toMatchObject([
      { bank_name: 'BCA', account_number: '0012345678', account_holder: 'Toko', is_active: false },
    ])
  })

  it('memisahkan draf, konten dan tanggal saat berpindah halaman', async () => {
    const wrapper = mount(StoreSettingView)
    await flushPromises()
    const open = (id: string) => wrapper.get('nav select').setValue(id)
    const save = () => wrapper.get('.settings-savebar button').trigger('click')
    await open('shipping')
    await wrapper.get('textarea').setValue('Draf pengiriman.')
    await open('returns')
    await wrapper.get('input[type=date]').setValue('')
    await save()
    expect(mocks.saveSettings).toHaveBeenLastCalledWith({
      page_returns_content: JSON.stringify([{title:'', content:'Informasi pengembalian.'}]),
      policy_dates: '{"returns":null}',
    })
    await open('shipping')
    expect(wrapper.get('textarea').element.value).toBe('Draf pengiriman.')
    await save()
    expect(mocks.saveSettings).toHaveBeenLastCalledWith({
      page_shipping_content: JSON.stringify([{title:'', content:'Draf pengiriman.'}]),
      policy_dates: '{"shipping":"2027-01-01"}',
    })
    await open('privacy')
    await save()
    expect(mocks.saveSettings).toHaveBeenLastCalledWith({page_privacy_content:'[]', policy_dates:'{"privacy":"2027-01-04"}'})
    await open('faq')
    expect(wrapper.find('input[type=date]').exists()).toBe(false)
    await save()
    expect(Object.keys(mocks.saveSettings.mock.calls.at(-1)?.[0])).toEqual(['store_faqs'])
  })

  it('memuat contoh hanya ke draf setelah konfirmasi dan mempertahankan tanggal', async () => {
    const wrapper = mount(StoreSettingView)
    await flushPromises()
    const click = (label: string) => wrapper.findAll('button').find(b => b.text().trim() === label)!.trigger('click')
    await wrapper.get('nav select').setValue('terms')
    await click('Gunakan contoh')
    await click('Batal')
    expect(wrapper.get('textarea').element.value).toBe('Informasi ketentuan.')
    await click('Gunakan contoh')
    await click('Muat ke draf')
    expect(wrapper.get('details').text()).toContain('Isi contoh.')
    expect(mocks.saveSettings).not.toHaveBeenCalled()
    await click('Simpan perubahan')
    expect(mocks.saveSettings).toHaveBeenLastCalledWith({
      page_terms_content: '[{"title":"Contoh","content":"Isi contoh."}]',
      policy_dates: '{"terms":"2027-01-03"}',
    })
  })

  it('memeriksa, mengurutkan, meninjau dan menghapus bagian ketentuan', async () => {
    const wrapper = mount(StoreSettingView)
    await flushPromises()
    const click = (label: string) => wrapper.findAll('button').find(b => b.text().trim() === label)!.trigger('click')
    await wrapper.get('nav select').setValue('terms')
    await click('Tambah bagian')
    expect(wrapper.get('#section-1 .toggle').attributes('aria-expanded')).toBe('true')
    await click('Simpan perubahan')
    expect(wrapper.get('[role=alert]').text()).toContain('nomor 2')
    expect(mocks.saveSettings).not.toHaveBeenCalled()
    await wrapper.get('#section-1 input').setValue('Judul baru')
    await wrapper.get('#section-1 textarea').setValue('Isi baru')
    await wrapper.get('#section-1 .action').trigger('click')
    await click('Pratinjau')
    expect(wrapper.get('details').text()).toContain('Isi baru')
    await click('Lanjutkan edit')
    await click('Hapus')
    await click('Ya, hapus')
    await click('Simpan perubahan')
    expect(mocks.saveSettings).toHaveBeenLastCalledWith({
      page_terms_content: JSON.stringify([{title:'', content:'Informasi ketentuan.'}]),
      policy_dates: '{"terms":"2027-01-03"}',
    })
  })
})
