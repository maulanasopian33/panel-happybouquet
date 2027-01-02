<script setup lang="ts">
import HelpPageEditor from '@/components/settings/HelpPageEditor.vue'
import SeoEditor from '@/components/SeoEditor.vue'
import { ref, computed, onMounted } from 'vue';
import { useSetting, type StoreSettings } from '@/composables/useSetting';
import MediaPicker from '@/components/media/MediaPicker.vue'
import { getMediaUrl } from '@/lib/mediaUrl'
import type { MediaItem } from '@/services/mediaService'
import {
    isAboutCtaTarget,
    isAboutMediaPath,
    moveItem,
    parseAboutBrandStory,
    parseAboutValues,
    parseFaqItems,
    parsePrivacySections,
    type AboutBrandStory,
    type AboutValue,
    parsePolicySections,
    type PolicySection,
} from '@/lib/storeContent'
import {
    Save,
    Store,
    Globe,
    Search,
    Share2,
    Truck,
    CreditCard,
    Sparkles,
    CheckCircle2,
    Plus,
    Trash2,
    FileText,
    HelpCircle,
    MessageSquare,
    Award,
    PackageCheck,
    ShieldCheck
} from 'lucide-vue-next';

const { settings, loading, saving, error, fetchSettings, saveSettings } = useSetting();

const helpPages = [
  { id: 'faq', field: 'store_faqs', title: 'Pertanyaan umum (FAQ)', icon: HelpCircle, group: 'Bantuan pelanggan',
    hint: 'Tulis satu pertanyaan dan jawaban per bagian. Gunakan bahasa yang biasa dipakai pelanggan.' },
  { id: 'shipping', field: 'page_shipping_content', title: 'Pengiriman', icon: Truck, group: 'Bantuan pelanggan',
    hint: 'Jelaskan cara menerima pesanan. Jadwal dan tarif tampil otomatis dari menu Ongkir & pembayaran.' },
  { id: 'returns', field: 'page_returns_content', title: 'Pengembalian dan penggantian', icon: PackageCheck, group: 'Bantuan pelanggan',
    hint: 'Jelaskan syarat, batas waktu, dan langkah mengajukan penggantian atau pengembalian dana.' },
  { id: 'terms', field: 'page_terms_content', title: 'Ketentuan layanan', icon: FileText, group: 'Ketentuan toko',
    hint: 'Pisahkan aturan pemesanan, pembayaran, dan penggunaan layanan agar mudah dicari.' },
  { id: 'privacy', field: 'page_privacy_content', title: 'Kebijakan privasi', icon: ShieldCheck, group: 'Ketentuan toko',
    hint: 'Jelaskan data yang dikumpulkan, penggunaannya, dan cara pelanggan menghubungi toko.' },
] as const
const settingTabs = [
  { id: 'store', title: 'Profil toko', icon: Store, group: 'Operasional' },
  { id: 'checkout', title: 'Ongkir & pembayaran', icon: CreditCard, group: 'Operasional' },
  { id: 'home', title: 'Konten beranda', icon: Sparkles, group: 'Situs web' },
  { id: 'about', title: 'Tentang Kami', icon: Award, group: 'Situs web' },
  { id: 'seo', title: 'SEO & pencarian', icon: Globe, group: 'Situs web' },
  ...helpPages,
] as const
const groups = [...new Set(settingTabs.map(tab => tab.group))].map(title => ({
    title, tabs: settingTabs.filter(tab => tab.group === title),
}))
type SettingsTab = typeof settingTabs[number]['id']
type HelpPage = typeof helpPages[number]
const activeTab = ref<SettingsTab>('store')
const activeHelp = computed(() => helpPages.find(page => page.id === activeTab.value))
const editor = ref<InstanceType<typeof HelpPageEditor>>()
const drafts = ref<Record<string, PolicySection[]>>({})
const dates = ref<Record<string, string>>({})
const baseline = ref<Record<string, string>>({})
const snapshot = (id: string) => JSON.stringify([drafts.value[id], dates.value[id] || ''])
const dirty = (id: string) => !!baseline.value[id] && baseline.value[id] !== snapshot(id)
const ready = ref(false)
const example = computed(() => {
    const page = activeHelp.value
    if (!page) return []
    if (page.id === 'faq') return parseFaqItems().map(({ q, a }) => ({ title: q, content: a }))
    if (page.id === 'privacy') return parsePrivacySections()
    return parsePolicySections(settings.value.policy_templates?.[page.field])
})

function helpPayload(page: HelpPage): Partial<StoreSettings> {
    const rows = drafts.value[page.id]!
    if (page.id === 'faq') {
        return { store_faqs: JSON.stringify(rows.map(({ title, content }) => ({ q: title, a: content }))) }
    }
    return {
        [page.field]: JSON.stringify(rows),
        policy_dates: JSON.stringify({ [page.id]: dates.value[page.id] || null }),
    }
}
const form = ref<Partial<StoreSettings>>({});
const saved = ref(false);
const aboutError = ref('')
const mediaPickerOpen = ref(false)
const merchant=ref<{shipping?:{region:string;cost:number;days:number};returns?:{days:number}}>({})
const profile = ref<any>({days:[], schedule:[]})
const areas = ref('')
const days = {Monday:'Senin',Tuesday:'Selasa',Wednesday:'Rabu',Thursday:'Kamis',Friday:'Jumat',Saturday:'Sabtu',Sunday:'Minggu'}
const pages = {home:'Beranda',products:'Katalog',about:'Tentang',contact:'Kontak',faq:'FAQ',promo:'Promo',shipping:'Pengiriman',terms:'Ketentuan',privacy:'Privasi',returns:'Pengembalian',blog:'Blog',links:'Tautan',tracking:'Pelacakan',checkout:'Checkout',account:'Akun',wishlist:'Favorit',maintenance:'Pemeliharaan'}
const pageKey = ref<keyof typeof pages>('home')

// Helper Parse JSON aman
function safeParse<T>(val: any, fallback: T): T {
    if (!val) return fallback;
    if (typeof val === 'object') return val;
    try {
        const parsed = JSON.parse(val);
        return parsed && typeof parsed === 'object' ? parsed : fallback;
    } catch {
        return fallback;
    }
}

// State Form Khusus Tab Dinamis
const shippingList = ref<any[]>([]);
const bankList = ref<any[]>([]);
const testimonialsList = ref<any[]>([]);
const trustStatsList = ref<any[]>([]);
const aboutStoryDefaults: AboutBrandStory = {
  title: '',
  subtitle: '',
  story_p1: 'Kami merangkai buket bunga, uang, snack, dan hampers sesuai momen dan pesan yang ingin Anda sampaikan.',
  story_p2: '',
  years_experience: '',
  image_url: '',
  image_alt: 'Rangkaian bunga dengan pita satin',
  cta_text: 'Lihat koleksi',
  cta_target: '/products',
  values_title: 'Nilai kami',
  values_description: '',
}
const brandStoryForm = ref<AboutBrandStory>({ ...aboutStoryDefaults })
const aboutValuesList = ref<AboutValue[]>([])
const aboutImagePreview = computed(() =>
  isAboutMediaPath(brandStoryForm.value.image_url) ? getMediaUrl(brandStoryForm.value.image_url) : ''
)
const methods = ref<any[]>([])
const slots = ['Pagi (09.00–12.00)', 'Siang (13.00–16.00)', 'Sore (17.00–20.00)']
const rules = ref({ capacity:[0,0,0], disabled:[] as string[], cutoff:'' })
const holidays = ref('')
const bankWarning = computed(() => {
    const active = bankList.value.filter(bank => bank.is_active !== false)
    if (active.some(bank => !bank.bank_name?.trim() || !bank.account_holder?.trim() ||
        !/^\d{5,34}$/.test(String(bank.account_number || '').replace(/[ .-]/g, '')))) {
        return 'Lengkapi bank, nama pemilik, dan nomor rekening 5–34 digit atau nonaktifkan rekening tersebut.'
    }
    if (!active.length && methods.value.some(method => method.is_active !== false && method.kind === 'transfer')) {
        return 'Transfer belum dapat dipakai pembeli. Tambahkan rekening aktif atau nonaktifkan metode transfer.'
    }
    return ''
})
function inferPaymentKind(method: any): 'transfer' | 'cod' | 'manual' {
    if (method.kind === 'transfer' || method.kind === 'cod' || method.kind === 'manual') return method.kind
    const label = [method.id, method.name].join(' ').replace(/[_-]/g, ' ')
    if (/\bcod\b|bayar di tempat/i.test(label)) return 'cod'
    if (/transfer|\bbank\b/i.test(label)) return 'transfer'
    return 'manual'
}
function changePaymentKind(method: any) {
    if (method.kind === 'cod') method.rate = 0
    else if (method.rate === 0) method.rate = 1
}
function addMethod() {
  methods.value.push({id:crypto.randomUUID(), name:'', kind:'manual', rate:1, is_active:true})
}
onMounted(async () => {
    await fetchSettings();
    form.value = { seo_training:'allow',seo_robots_directive:'index, follow', ...settings.value };
    if (error.value) return
    dates.value = safeParse(settings.value.policy_dates, {})
    merchant.value=safeParse(settings.value.seo_merchant,{})
    Object.assign(profile.value, safeParse(settings.value.seo_profile, {}))
    areas.value = (profile.value.areas || []).join(', ')
    const delivery = safeParse<any>(settings.value.delivery_rules, {})
    Object.assign(rules.value, delivery)
    holidays.value = (delivery.holidays || []).join(', ')
    methods.value = safeParse<any[]>(settings.value.payment_methods_config, [])
      .map((method: any) => ({ ...method, kind: inferPaymentKind(method), rate: Number(method.rate) }))
    shippingList.value = safeParse(settings.value.shipping_options, [])
    bankList.value = safeParse<any[]>(settings.value.store_bank_accounts, [])
      .map((bank: any) => ({
        ...bank,
        account_number: String(bank.account_number ?? ''),
        is_active: bank.is_active !== false,
      }))
    testimonialsList.value = safeParse(settings.value.home_testimonials, [])
    trustStatsList.value = safeParse(settings.value.home_trust_stats, [])
    for (const page of helpPages) {
        const source = settings.value[page.field]
        drafts.value[page.id] = page.id === 'faq'
            ? parseFaqItems(source).map(({ q, a }) => ({ title: q, content: a }))
            : page.id === 'privacy' ? parsePrivacySections(source) : parsePolicySections(source)
        baseline.value[page.id] = snapshot(page.id)
    }
    ready.value = true
    brandStoryForm.value = parseAboutBrandStory(settings.value.about_brand_story, aboutStoryDefaults)
    aboutValuesList.value = parseAboutValues(settings.value.about_values)
});

// Aksi Item List
const addShipping = () => {
    shippingList.value.push({ id: Date.now(), name: 'Opsi Pengiriman Baru', description: 'Estimasi pengantaran...', cost: 20000, is_active: true, eta: '1 hari' });
};
const removeShipping = (index: number) => {
    shippingList.value.splice(index, 1);
};

const addBank = () => {
    bankList.value.push({ bank_name: '', account_number: '', account_holder: '', is_active: true });
};
const removeBank = (index: number) => {
    bankList.value.splice(index, 1);
};

const addTestimonial = () => {
    testimonialsList.value.push({ name: 'Nama Pelanggan', location: 'Kota, Provinsi', tag: 'Momen Spesial', text: 'Tuliskan ulasan pelanggan di sini...' });
};
const removeTestimonial = (index: number) => {
    testimonialsList.value.splice(index, 1);
};

const addAboutValue = () => {
    if (aboutValuesList.value.length < 12) aboutValuesList.value.push({ title: '', desc: '' })
};
const removeAboutValue = (index: number) => {
    aboutValuesList.value.splice(index, 1)
};
const moveAboutValue = (index: number, offset: -1 | 1) => {
    aboutValuesList.value = moveItem(aboutValuesList.value, index, offset)
};
const selectAboutImage = (media: MediaItem) => {
    if (!isAboutMediaPath(media.path)) {
        aboutError.value = 'Foto harus dipilih dari Media Library.'
        return
    }
    brandStoryForm.value.image_url = media.path
    brandStoryForm.value.image_alt = media.alt || media.originalName
    mediaPickerOpen.value = false
    aboutError.value = ''
};

// Field Profil Toko
const storeFields: { key: keyof StoreSettings; label: string; placeholder: string; textarea?: boolean; hint?: string }[] = [
    { key: 'brand_name', label: 'Nama Toko / Brand', placeholder: 'HappyBouquet' },
    { key: 'whatsapp_number', label: 'Nomor WhatsApp Pemesanan', placeholder: '6281234567890', hint: 'Format internasional tanpa tanda +, contoh: 6281234567890' },
    { key: 'email', label: 'Email Resmi', placeholder: 'hello@happybouquet.id' },
    { key: 'address', label: 'Alamat Atelier / Toko Fisik', placeholder: 'Alamat lengkap toko', textarea: true },
    { key: 'hours', label: 'Jam Operasional Toko', placeholder: 'Buka Setiap Hari: 08:00 - 21:00 WIB' },
    { key: 'instagram_url', label: 'Tautan Akun Instagram', placeholder: 'https://instagram.com/happybouquet.id' },
    { key: 'tiktok_url', label: 'Tautan Akun TikTok', placeholder: 'https://tiktok.com/@happybouquet.id' },
    { key: 'shopee_url', label: 'Link Toko Shopee (Opsional)', placeholder: 'https://shopee.co.id/happybouquet' },
    { key: 'tiktok_shop_url', label: 'Link Toko TikTok Shop (Opsional)', placeholder: 'https://shop.tiktok.com/@happybouquet.id' },
];

// SERP Preview
const previewTitle = computed(() => form.value.seo_meta_title || 'HappyBouquet');
const previewDesc = computed(() => form.value.seo_meta_description || 'Tambahkan deskripsi toko');
const previewUrl = computed(() => form.value.seo_canonical_url || 'https://happybouquet.web.id');
const previewImg = computed(() => form.value.seo_og_image || 'https://happybouquet.web.id/default.png');
const titleCharCount = computed(() => (form.value.seo_meta_title || '').length);
const descCharCount = computed(() => (form.value.seo_meta_description || '').length);
const activeTabInfo = computed(() => settingTabs.find((tab) => tab.id === activeTab.value) ?? settingTabs[0]);

const selectTab = (tab: SettingsTab) => {
    activeTab.value = tab;
    saved.value = false;
    aboutError.value = '';
};

const handleSave = async () => {
    saved.value = false;
    aboutError.value = ''
    try {
        const page = activeHelp.value
        const selected = activeTab.value
        if (!ready.value || saving.value) return
        if (selected === 'checkout' && bankWarning.value) {
            document.getElementById('rekening-pembayaran')?.focus()
            return
        }
        if (page && !editor.value?.validate()) return
        const submitted = snapshot(selected)
        if (activeTab.value === 'about') {
          if (!brandStoryForm.value.story_p1.trim() || brandStoryForm.value.story_p1.length > 2000) {
            aboutError.value = 'Isi cerita utama wajib diisi (maksimal 2.000 karakter).'
            return
          }
          const fieldLimits = [
            [brandStoryForm.value.title, 120],
            [brandStoryForm.value.subtitle, 240],
            [brandStoryForm.value.story_p2, 2000],
            [brandStoryForm.value.years_experience, 30],
            [brandStoryForm.value.image_url, 1000],
            [brandStoryForm.value.image_alt, 300],
            [brandStoryForm.value.cta_text, 80],
            [brandStoryForm.value.values_title, 120],
            [brandStoryForm.value.values_description, 500],
          ] as const
          if (fieldLimits.some(([value, limit]) => value.length > limit)) {
            aboutError.value = 'Ada isian yang melewati batas karakter. Periksa kembali judul, subjudul, foto, dan pengantar nilai.'
            return
          }
          if (!isAboutCtaTarget(brandStoryForm.value.cta_target)) {
            aboutError.value = 'Pilih tujuan tombol yang tersedia.'
            return
          }
          if (brandStoryForm.value.image_url && !isAboutMediaPath(brandStoryForm.value.image_url)) {
            aboutError.value = 'Foto harus berasal dari Media Library.'
            return
          }
          if (aboutValuesList.value.length > 12 || aboutValuesList.value.some(({ title, desc }) =>
            !title.trim() || title.length > 100 || !desc.trim() || desc.length > 1000
          )) {
            aboutError.value = 'Lengkapi judul dan penjelasan setiap nilai. Maksimal 12 nilai, judul 100 karakter, dan penjelasan 1.000 karakter.'
            return
          }
        }
        if (activeTab.value === 'seo') {
          form.value.seo_merchant = JSON.stringify(merchant.value)
          form.value.seo_profile = JSON.stringify({
            ...Object.fromEntries(Object.entries(profile.value).filter(([,value])=>value!=='')),
            areas:areas.value.split(',').map(s=>s.trim()).filter(Boolean),
          })
        }
        const editable = Object.entries(form.value).filter(([key]) => activeTab.value === 'seo'
          ? key.startsWith('seo_') : storeFields.some(f=>f.key===key))
        const payload: Partial<StoreSettings> = page ? helpPayload(page) : activeTab.value === 'checkout' ? {
            shipping_options: JSON.stringify(shippingList.value.map(s => ({ ...s, cost:s.pickup ? 0 : s.cost }))),
            delivery_rules: JSON.stringify({ ...rules.value, cutoff:rules.value.cutoff || undefined,
                holidays: holidays.value.split(',').map(d => d.trim()).filter(Boolean) }),
            payment_methods_config: JSON.stringify(methods.value),
            store_bank_accounts: JSON.stringify(bankList.value),
        } : activeTab.value === 'home' ? {
            home_testimonials: JSON.stringify(testimonialsList.value),
            home_trust_stats: JSON.stringify(trustStatsList.value),
        } : activeTab.value === 'about' ? {
            about_brand_story: JSON.stringify(brandStoryForm.value),
            about_values: JSON.stringify(aboutValuesList.value),
        } : Object.fromEntries(editable)
        await saveSettings(payload);
        if (page) baseline.value[selected] = submitted
        if (selected !== activeTab.value) return
        saved.value = true;
        setTimeout(() => {
            saved.value = false;
        }, 4000);
    } catch {
        // error sudah ditangani useSetting
    }
};
</script>

<template>
    <div class="settings-page mx-auto w-full max-w-[1280px] space-y-4 pb-28 sm:py-4 sm:pb-28 lg:px-4">
        <header class="settings-hero hidden sm:block relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-5 shadow-soft dark:border-white/10 dark:bg-surface-850 sm:p-7">
            <div class="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-primary-100/70 blur-3xl dark:bg-primary-500/10"></div>
            <div class="relative flex flex-col gap-5 sm:flex-row sm:items-center">
                <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary-950 text-primary-300 shadow-soft dark:border dark:border-primary-400/30">
                    <Store class="h-7 w-7" aria-hidden="true" />
                </div>
                <div class="min-w-0">
                    <p class="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-primary-700 dark:text-primary-300">Pusat pengelolaan toko</p>
                    <h1 class="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">Pengaturan toko</h1>
                    <p class="mt-2 max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-300">
                        Atur profil, operasional, konten, dan tampilan pencarian toko dari satu tempat.
                        Perubahan disimpan per kategori.
                    </p>
                </div>
            </div>
        </header>

        <h1 class="sr-only sm:hidden">Pengaturan toko</h1>
        <div class="grid items-start gap-5 xl:grid-cols-[16rem_minmax(0,1fr)]">
        <nav class="rounded-2xl border border-slate-200 bg-white p-3 shadow-soft dark:border-white/10 dark:bg-surface-850 xl:sticky xl:top-2 xl:max-h-[calc(100dvh-2rem)] xl:overflow-y-auto" aria-label="Kategori pengaturan">
            <label class="grid gap-2 text-sm font-semibold xl:hidden">
                Pilih menu pengaturan
                <select :value="activeTab" @change="selectTab(($event.target as HTMLSelectElement).value as SettingsTab)">
                    <optgroup v-for="group in groups" :key="group.title" :label="group.title">
                        <option v-for="tab in group.tabs" :key="tab.id" :value="tab.id">
                            {{ tab.title }}{{ dirty(tab.id) ? ' • Draf' : '' }}
                        </option>
                    </optgroup>
                </select>
            </label>
            <div v-for="group in groups" :key="group.title" class="hidden py-2 first:pt-0 xl:block">
                <p class="mb-1 px-3 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">{{ group.title }}</p>
                <button v-for="tab in group.tabs" :key="tab.id" type="button" :aria-pressed="activeTab === tab.id"
                    class="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold focus-visible:outline-offset-2"
                    :class="activeTab === tab.id ? 'bg-primary-950 text-primary-100 dark:bg-primary-300 dark:text-primary-950' : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10'"
                    @click="selectTab(tab.id)">
                    <component :is="tab.icon" class="h-5 w-5 shrink-0" aria-hidden="true" />
                    {{ tab.title }}
                    <span v-if="dirty(tab.id)" class="ml-auto rounded-full bg-amber-100 px-1.5 text-xs text-amber-950">Draf</span>
                </button>
            </div>
        </nav>

        <div class="min-w-0 space-y-5">

        <div class="settings-savebar sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-soft dark:border-white/10 dark:bg-surface-900">
            <div class="min-w-0">
                <p class="text-base font-bold text-slate-900 dark:text-slate-100">{{ activeTabInfo.title }}</p>
                <p class="text-xs text-slate-600 dark:text-slate-300" role="status" aria-live="polite">
                    {{ saving ? 'Sedang menyimpan perubahan…' : dirty(activeTab) ? 'Draf belum disimpan. Hanya halaman ini yang akan diperbarui.' : saved ? 'Perubahan berhasil disimpan.' : 'Simpan setelah selesai mengubah kategori ini.' }}
                </p>
            </div>
            <button
                type="button"
                @click="handleSave"
                :disabled="saving || !ready"
                class="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary-950 px-5 py-2.5 text-sm font-bold text-primary-100 shadow-soft transition-colors hover:bg-primary-800 dark:bg-primary-300 dark:text-primary-950 dark:hover:bg-primary-200 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
                <Save class="h-4 w-4" aria-hidden="true" />
                <span>{{ saving ? 'Menyimpan…' : 'Simpan perubahan' }}</span>
            </button>
        </div>

        <!-- Alert Error & Success -->
        <div v-if="error" role="alert" class="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200">
            {{ error }}
        </div>
        <div v-if="saved && !dirty(activeTab)" role="status" aria-live="polite" class="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
            <CheckCircle2 class="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-300" aria-hidden="true" />
            <span>Perubahan telah disimpan.</span>
        </div>

        <!-- Loading -->
        <div v-if="loading" role="status" aria-live="polite" class="rounded-2xl border border-slate-200 bg-white px-5 py-16 text-center text-sm text-slate-600 shadow-soft dark:border-white/10 dark:bg-surface-850 dark:text-slate-300">
            <div class="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" aria-hidden="true"></div>
            Memuat data pengaturan…
        </div>

        <!-- Content Area -->
        <div v-else-if="ready" class="space-y-6">
            
            <!-- ==================== TAB 1: PROFIL & KONTAK TOKO ==================== -->
            <div v-if="activeTab === 'store'" class="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-8 space-y-6">
                <div>
                    <h2 class="text-base font-bold text-gray-900">Informasi Brand &amp; Kontak</h2>
                    <p class="text-xs text-gray-500 mt-0.5">Data ini digunakan untuk header, footer, checkout WhatsApp, dan kontak resmi di seluruh storefront.</p>
                </div>

                <div class="space-y-5 pt-2">
                    <div v-for="f in storeFields" :key="f.key" class="grid grid-cols-1 md:grid-cols-3 gap-2 items-start">
                        <div class="pt-2">
                            <label class="block text-sm font-bold text-gray-700">{{ f.label }}</label>
                            <p v-if="f.hint" class="text-[11px] text-gray-400 mt-0.5">{{ f.hint }}</p>
                        </div>
                        <div class="md:col-span-2">
                            <textarea
                                v-if="f.textarea"
                                v-model="(form as any)[f.key]"
                                rows="3"
                                :placeholder="f.placeholder"
                                class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 text-sm outline-none transition-all resize-none"
                            ></textarea>
                            <input
                                v-else
                                v-model="(form as any)[f.key]"
                                type="text"
                                :placeholder="f.placeholder"
                                class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 text-sm outline-none transition-all"
                            />
                        </div>
                    </div>
                </div>
            </div>

            <!-- ==================== TAB 2: PENGIRIMAN & PEMBAYARAN ==================== -->
            <div v-if="activeTab === 'checkout'" class="space-y-6">
                <section class="bg-white rounded-2xl p-6 space-y-4">
                    <h2 class="text-lg font-bold">Jadwal pengiriman (WIB)</h2>
                    <label class="block">Batas pemesanan harian <input type="time" v-model="rules.cutoff" class="border rounded-lg p-2" /></label>
                    <label class="block">Tanggal libur (pisahkan dengan koma)
                        <input v-model="holidays" placeholder="2027-01-01, 2027-01-02" class="w-full border rounded-lg p-2" />
                    </label>
                    <p>Kuota per hari dan slot. Isi 0 untuk tanpa batas.</p>
                    <div v-for="(slot,i) in slots" :key="slot" class="flex flex-wrap gap-4 items-center">
                      <label>{{ slot }} <input type="number" min="0" max="9999" class="w-24 p-2 border rounded-lg" v-model.number="rules.capacity[i]" /></label>
                      <label><input type="checkbox" v-model="rules.disabled" :value="slot" /> Tutup</label>
                    </div>
                    <h2 class="text-lg font-bold">Metode pembayaran</h2>
                    <div v-for="(method,i) in methods" :key="method.id" class="flex flex-wrap gap-3 items-center">
                        <label>Nama <input class="border p-2 rounded-lg" v-model="method.name" /></label>
                        <label>Jenis
                          <select v-model="method.kind" :aria-label="`Jenis metode pembayaran ${i + 1}`" class="border p-2 rounded-lg" @change="changePaymentKind(method)">
                            <option value="transfer">Transfer</option>
                            <option value="cod">Bayar di tempat (COD)</option>
                            <option value="manual">Konfirmasi manual</option>
                          </select>
                        </label>
                        <label>Bagian awal (1 = 100%)
                          <input type="number" :aria-label="`Bagian awal metode pembayaran ${i + 1}`" :min="method.kind === 'cod' ? 0 : 0.0001" max="1" step="0.0001" class="border p-2 rounded-lg" v-model.number="method.rate" />
                        </label>
                        <label><input type="checkbox" :aria-label="`Aktifkan metode pembayaran ${i + 1}`" v-model="method.is_active" /> Aktif</label>
                        <button type="button" @click="methods.splice(i,1)">Hapus</button>
                    </div>
                    <button type="button" class="text-rose-700 font-bold" @click="addMethod">+ Tambah metode</button>
                </section>
                <!-- Opsi Pengiriman Checkout -->
                <div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-8 space-y-6">
                    <div class="flex items-center justify-between border-b border-gray-100 pb-4">
                        <div>
                            <h2 class="text-base font-bold text-gray-900 flex items-center gap-2">
                                <Truck class="w-5 h-5 text-rose-600" />
                                Opsi Pengiriman &amp; Tarif Ongkir Storefront
                            </h2>
                            <p class="text-xs text-gray-500 mt-0.5">Pilihan opsi kurir dan ongkir yang muncul saat pelanggan checkout di storefront.</p>
                        </div>
                        <button
                            @click="addShipping"
                            class="px-3.5 py-1.5 rounded-xl bg-gray-100 hover:bg-rose-50 hover:text-rose-600 text-gray-700 text-xs font-bold transition-all flex items-center gap-1.5"
                        >
                            <Plus class="w-3.5 h-3.5" />
                            <span>Tambah Opsi</span>
                        </button>
                    </div>

                    <div class="space-y-3">
                        <div
                            v-for="(ship, idx) in shippingList"
                            :key="ship.id || idx"
                            class="p-4 rounded-xl border border-gray-200/80 bg-gray-50/50 space-y-3"
                        >
                            <div class="flex items-center justify-between">
                                <label><input type="checkbox" v-model="ship.is_active" /> Aktif</label>
                                <label><input type="checkbox" v-model="ship.pickup" /> Ambil di toko (gratis)</label>
                                <span class="text-xs font-bold text-rose-600 uppercase tracking-wider">Opsi #{{ idx + 1 }}</span>
                                <button
                                    @click="removeShipping(idx)"
                                    class="text-gray-400 hover:text-red-600 p-1 rounded-lg hover:bg-red-50 transition-colors"
                                    title="Hapus Opsi"
                                >
                                    <Trash2 class="w-4 h-4" />
                                </button>
                            </div>
                            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div>
                                    <label class="block text-xs font-bold text-gray-600 mb-1">Nama Layanan</label>
                                    <input
                                        v-model="ship.name"
                                        type="text"
                                        placeholder="Cth: Pengiriman Standar"
                                        class="w-full px-3 py-2 rounded-lg bg-white border border-gray-200 text-xs outline-none focus:border-rose-500"
                                    />
                                </div>
                                <div>
                                    <label class="block text-xs font-bold text-gray-600 mb-1">Biaya Ongkir (Rp)</label>
                                    <input
                                        v-model.number="ship.cost" :disabled="ship.pickup" min="0"
                                        type="number"
                                        placeholder="15000"
                                        class="w-full px-3 py-2 rounded-lg bg-white border border-gray-200 text-xs outline-none focus:border-rose-500"
                                    />
                                </div>
                                <div>
                                    <label class="block text-xs font-bold text-gray-600 mb-1">Estimasi Tiba</label>
                                    <input
                                        v-model="ship.eta"
                                        type="text"
                                        placeholder="3-5 hari kerja"
                                        class="w-full px-3 py-2 rounded-lg bg-white border border-gray-200 text-xs outline-none focus:border-rose-500"
                                    />
                                </div>
                            </div>
                            <div>
                                <label class="block mb-3">Zona layanan <input class="border rounded-lg p-2" v-model="ship.zone" /></label>
                                <label class="block text-xs font-bold text-gray-600 mb-1">Deskripsi Tambahan</label>
                                <input
                                    v-model="ship.description"
                                    type="text"
                                    placeholder="Penjelasan layanan..."
                                    class="w-full px-3 py-2 rounded-lg bg-white border border-gray-200 text-xs outline-none focus:border-rose-500"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Rekening Bank & Pembayaran -->
                <p v-if="bankWarning" id="rekening-pembayaran" role="alert" tabindex="-1" class="scroll-mt-32 rounded-xl p-4 bg-amber-50 text-amber-950">{{ bankWarning }}</p>
                <div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-8 space-y-6">
                    <div class="flex items-center justify-between border-b border-gray-100 pb-4">
                        <div>
                            <h2 class="text-base font-bold text-gray-900 flex items-center gap-2">
                                <CreditCard class="w-5 h-5 text-rose-600" />
                                Rekening Bank &amp; Metode Pembayaran
                            </h2>
                            <p class="text-xs text-gray-500 mt-0.5">Rekening aktif ditawarkan saat checkout transfer. Nomor rekening hanya ditampilkan pada penawaran dan pelacakan pesanan.</p>
                        </div>
                        <button
                            type="button"
                            @click="addBank"
                            class="px-3.5 py-1.5 rounded-xl bg-gray-100 hover:bg-rose-50 hover:text-rose-600 text-gray-700 text-xs font-bold transition-all flex items-center gap-1.5"
                        >
                            <Plus class="w-3.5 h-3.5" />
                            <span>Tambah Rekening</span>
                        </button>
                    </div>

                    <div class="space-y-3">
                        <div
                            v-for="(bank, idx) in bankList"
                            :key="idx"
                            class="p-4 rounded-xl border border-gray-200/80 bg-gray-50/50 flex flex-col sm:flex-row items-center gap-3"
                        >
                            <div class="w-full sm:w-1/4">
                                <label class="block text-xs font-bold text-gray-600 mb-1">Nama Bank / Gateway</label>
                                <input
                                    v-model="bank.bank_name"
                                    type="text"
                                    placeholder="BCA"
                                    class="w-full px-3 py-2 rounded-lg bg-white border border-gray-200 text-xs outline-none focus:border-rose-500 font-bold"
                                />
                            </div>
                            <div class="w-full sm:w-1/3">
                                <label class="block text-xs font-bold text-gray-600 mb-1">Nomor Rekening</label>
                                <input
                                    v-model="bank.account_number"
                                    type="text"
                                    placeholder="8831234567"
                                    inputmode="numeric"
                                    autocomplete="off"
                                    class="w-full px-3 py-2 rounded-lg bg-white border border-gray-200 text-xs outline-none focus:border-rose-500 font-mono"
                                />
                            </div>
                            <div class="w-full sm:w-1/3">
                                <label class="block text-xs font-bold text-gray-600 mb-1">Nama Pemilik Rekening</label>
                                <input
                                    v-model="bank.account_holder"
                                    type="text"
                                    placeholder="PT Happy Bouquet Indonesia"
                                    class="w-full px-3 py-2 rounded-lg bg-white border border-gray-200 text-xs outline-none focus:border-rose-500"
                                />
                            </div>
                            <label class="flex items-center gap-2 text-xs font-semibold text-gray-700">
                                <input v-model="bank.is_active" :aria-label="`Aktifkan rekening ${idx + 1}`" type="checkbox" />
                                Aktif untuk pembayaran
                            </label>
                            <button
                                type="button"
                                @click="removeBank(idx)"
                                class="text-gray-400 hover:text-red-600 p-2 rounded-lg hover:bg-red-50 self-end sm:self-center transition-colors"
                            >
                                <Trash2 class="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- ==================== TAB 3: KONTEN BERANDA ==================== -->
            <div v-if="activeTab === 'home'" class="space-y-6">
                <!-- Counter Pencapaian Toko -->
                <div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-8 space-y-6">
                    <div>
                        <h2 class="text-base font-bold text-gray-900 flex items-center gap-2">
                            <Award class="w-5 h-5 text-rose-600" />
                            Angka Pencapaian Toko (Trust Counter)
                        </h2>
                        <p class="text-xs text-gray-500 mt-0.5">3 metrik reputasi yang tampil di strip pencapaian beranda.</p>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div v-for="(stat, idx) in trustStatsList" :key="idx" class="p-4 rounded-xl border border-gray-200 bg-gray-50/60 space-y-2">
                            <div>
                                <label class="block text-xs font-bold text-gray-600 mb-1">Angka / Nilai</label>
                                <input
                                    v-model="stat.value"
                                    type="text"
                                    placeholder="500+"
                                    class="w-full px-3 py-2 rounded-lg bg-white border border-gray-200 text-xs font-bold outline-none focus:border-rose-500"
                                />
                            </div>
                            <div>
                                <label class="block text-xs font-bold text-gray-600 mb-1">Label Keterangan</label>
                                <input
                                    v-model="stat.label"
                                    type="text"
                                    placeholder="Pelanggan Puas"
                                    class="w-full px-3 py-2 rounded-lg bg-white border border-gray-200 text-xs outline-none focus:border-rose-500"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Testimoni Pelanggan -->
                <div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-8 space-y-6">
                    <div class="flex items-center justify-between border-b border-gray-100 pb-4">
                        <div>
                            <h2 class="text-base font-bold text-gray-900 flex items-center gap-2">
                                <MessageSquare class="w-5 h-5 text-rose-600" />
                                Testimoni Pelanggan Beranda
                            </h2>
                            <p class="text-xs text-gray-500 mt-0.5">Kurasi ulasan pembeli yang dipamerkan di bagian Cerita Bahagia beranda.</p>
                        </div>
                        <button
                            @click="addTestimonial"
                            class="px-3.5 py-1.5 rounded-xl bg-gray-100 hover:bg-rose-50 hover:text-rose-600 text-gray-700 text-xs font-bold transition-all flex items-center gap-1.5"
                        >
                            <Plus class="w-3.5 h-3.5" />
                            <span>Tambah Ulasan</span>
                        </button>
                    </div>

                    <div class="space-y-4">
                        <div
                            v-for="(t, idx) in testimonialsList"
                            :key="idx"
                            class="p-4 rounded-xl border border-gray-200/80 bg-gray-50/50 space-y-3"
                        >
                            <div class="flex items-center justify-between">
                                <span class="text-xs font-bold text-rose-600 uppercase tracking-wider">Testimoni #{{ idx + 1 }}</span>
                                <button
                                    @click="removeTestimonial(idx)"
                                    class="text-gray-400 hover:text-red-600 p-1 rounded-lg hover:bg-red-50 transition-colors"
                                >
                                    <Trash2 class="w-4 h-4" />
                                </button>
                            </div>
                            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div>
                                    <label class="block text-xs font-bold text-gray-600 mb-1">Nama Pelanggan</label>
                                    <input
                                        v-model="t.name"
                                        type="text"
                                        placeholder="Raka Aditya"
                                        class="w-full px-3 py-2 rounded-lg bg-white border border-gray-200 text-xs outline-none focus:border-rose-500 font-bold"
                                    />
                                </div>
                                <div>
                                    <label class="block text-xs font-bold text-gray-600 mb-1">Lokasi</label>
                                    <input
                                        v-model="t.location"
                                        type="text"
                                        placeholder="Kota"
                                        class="w-full px-3 py-2 rounded-lg bg-white border border-gray-200 text-xs outline-none focus:border-rose-500"
                                    />
                                </div>
                                <div>
                                    <label class="block text-xs font-bold text-gray-600 mb-1">Tag Momen</label>
                                    <input
                                        v-model="t.tag"
                                        type="text"
                                        placeholder="Anniversary"
                                        class="w-full px-3 py-2 rounded-lg bg-white border border-gray-200 text-xs outline-none focus:border-rose-500"
                                    />
                                </div>
                            </div>
                            <div>
                                <label class="block text-xs font-bold text-gray-600 mb-1">Isi Ulasan</label>
                                <textarea
                                    v-model="t.text"
                                    rows="2"
                                    placeholder="Teks ulasan pembeli..."
                                    class="w-full px-3 py-2 rounded-lg bg-white border border-gray-200 text-xs outline-none focus:border-rose-500 resize-none"
                                ></textarea>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <HelpPageEditor v-if="activeHelp" ref="editor" :key="activeHelp.id"
                v-model="drafts[activeHelp.id]!" v-model:date="dates[activeHelp.id]"
                :faq="activeHelp.id === 'faq'" :example="example" :hint="activeHelp.hint" :title="activeHelp.title" />

            <!-- ==================== TAB: TENTANG KAMI ==================== -->
            <div v-if="activeTab === 'about'" class="space-y-6">
                <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-white/10 dark:bg-surface-850 sm:p-6">
                    <div class="flex items-start gap-3">
                        <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300">
                            <Award class="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div>
                            <h2 class="text-lg font-bold text-slate-900 dark:text-slate-100">Editor Tentang Kami</h2>
                            <p class="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">
                                Atur cerita, foto, ajakan bertindak, dan nilai brand yang tampil di halaman /about. Konten toko dan FAQ tetap dikelola di bagiannya masing-masing.
                            </p>
                        </div>
                    </div>
                </section>

                <section class="grid gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-white/10 dark:bg-surface-850 sm:p-6" aria-labelledby="about-story-title">
                    <div>
                        <h3 id="about-story-title" class="text-base font-bold text-slate-900 dark:text-slate-100">Cerita dan identitas brand</h3>
                        <p class="mt-1 text-sm text-slate-600 dark:text-slate-300">Gunakan bahasa yang jelas. Teks ditampilkan sebagai teks biasa.</p>
                    </div>
                    <div class="grid gap-4 sm:grid-cols-2">
                        <label class="grid gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                            Judul halaman
                            <input v-model="brandStoryForm.title" maxlength="120" placeholder="Contoh: Merangkai cerita, merayakan momen" />
                        </label>
                        <label class="grid gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                            Subjudul <span class="font-normal text-slate-500">(opsional)</span>
                            <input v-model="brandStoryForm.subtitle" maxlength="240" placeholder="Satu kalimat tentang brand Anda" />
                        </label>
                        <label class="grid gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                            Pengalaman (tahun) <span class="font-normal text-slate-500">(opsional)</span>
                            <input v-model="brandStoryForm.years_experience" maxlength="30" placeholder="Contoh: 4+" />
                        </label>
                    </div>
                    <label class="grid gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                        Cerita utama <span class="font-normal text-slate-500">Wajib, maksimal 2.000 karakter</span>
                        <textarea v-model="brandStoryForm.story_p1" required maxlength="2000" rows="5" />
                    </label>
                    <label class="grid gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                        Cerita lanjutan <span class="font-normal text-slate-500">(opsional, maksimal 2.000 karakter)</span>
                        <textarea v-model="brandStoryForm.story_p2" maxlength="2000" rows="4" />
                    </label>
                </section>

                <section class="grid gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-white/10 dark:bg-surface-850 sm:p-6" aria-labelledby="about-photo-title">
                    <div>
                        <h3 id="about-photo-title" class="text-base font-bold text-slate-900 dark:text-slate-100">Foto halaman</h3>
                        <p class="mt-1 text-sm text-slate-600 dark:text-slate-300">Pilih foto dari Media Library. Jika tidak ada foto pilihan, storefront memakai gambar default.</p>
                    </div>
                    <div class="grid gap-4 sm:grid-cols-[minmax(0,240px)_1fr] sm:items-start">
                        <div class="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-white/5">
                            <img v-if="aboutImagePreview" :src="aboutImagePreview" :alt="brandStoryForm.image_alt || 'Foto cerita brand'" class="aspect-[4/5] w-full object-cover" loading="lazy" />
                            <p v-else class="flex aspect-[4/5] items-center justify-center p-5 text-center text-sm text-slate-600 dark:text-slate-300">
                                {{ brandStoryForm.image_url ? 'Path foto lama tidak valid. Pilih foto baru atau hapus pilihan untuk memakai gambar default.' : 'Belum memilih foto. Gambar default storefront akan digunakan.' }}
                            </p>
                        </div>
                        <div class="grid gap-3">
                            <div class="flex flex-wrap gap-2">
                                <button type="button" class="min-h-11 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50 focus-visible:outline-offset-2 dark:border-white/15 dark:hover:bg-white/5" @click="mediaPickerOpen = true">
                                    Pilih dari Media Library
                                </button>
                                <button v-if="brandStoryForm.image_url" type="button" class="min-h-11 rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 focus-visible:outline-offset-2 dark:border-red-900/50 dark:text-red-300 dark:hover:bg-red-950/30" @click="brandStoryForm.image_url = ''; brandStoryForm.image_alt = ''">
                                    Hapus foto pilihan
                                </button>
                            </div>
                            <label class="grid gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                                Teks alternatif foto
                                <input v-model="brandStoryForm.image_alt" maxlength="300" placeholder="Jelaskan isi foto secara singkat" />
                            </label>
                        </div>
                    </div>
                </section>

                <section class="grid gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-white/10 dark:bg-surface-850 sm:p-6" aria-labelledby="about-values-title">
                    <div class="flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <h3 id="about-values-title" class="text-base font-bold text-slate-900 dark:text-slate-100">Nilai dan komitmen</h3>
                            <p class="mt-1 text-sm text-slate-600 dark:text-slate-300">Tambahkan sampai 12 nilai. Urutkan dengan tombol Naik dan Turun.</p>
                        </div>
                        <button type="button" :disabled="aboutValuesList.length >= 12" class="min-h-11 rounded-xl bg-slate-100 px-4 py-2 text-sm font-bold text-slate-800 hover:bg-primary-50 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white/10 dark:text-slate-100 dark:hover:bg-white/15" @click="addAboutValue">
                            <Plus class="mr-1 inline h-4 w-4" aria-hidden="true" />Tambah nilai
                        </button>
                    </div>
                    <div class="grid gap-3 sm:grid-cols-2">
                        <label class="grid gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                            Judul bagian
                            <input v-model="brandStoryForm.values_title" maxlength="120" />
                        </label>
                        <label class="grid gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                            Pengantar bagian <span class="font-normal text-slate-500">(opsional)</span>
                            <input v-model="brandStoryForm.values_description" maxlength="500" />
                        </label>
                    </div>
                    <div v-for="(value, index) in aboutValuesList" :key="index" class="grid gap-3 rounded-xl border border-slate-200 p-4 dark:border-white/10">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <strong class="text-sm text-slate-800 dark:text-slate-100">Nilai {{ index + 1 }}</strong>
                            <div class="flex gap-2">
                                <button type="button" :disabled="index === 0" :aria-label="`Pindahkan nilai ${index + 1} ke atas`" class="min-h-10 rounded-lg border border-slate-300 px-3 text-sm disabled:opacity-50 dark:border-white/15" @click="moveAboutValue(index, -1)">Naik</button>
                                <button type="button" :disabled="index === aboutValuesList.length - 1" :aria-label="`Pindahkan nilai ${index + 1} ke bawah`" class="min-h-10 rounded-lg border border-slate-300 px-3 text-sm disabled:opacity-50 dark:border-white/15" @click="moveAboutValue(index, 1)">Turun</button>
                                <button type="button" :aria-label="`Hapus nilai ${index + 1}`" class="min-h-10 rounded-lg border border-red-200 px-3 text-sm font-semibold text-red-700 dark:border-red-900/50 dark:text-red-300" @click="removeAboutValue(index)">Hapus</button>
                            </div>
                        </div>
                        <div class="grid gap-3 sm:grid-cols-2">
                            <label class="grid gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                                Nama nilai
                                <input v-model="value.title" required maxlength="100" />
                            </label>
                            <label class="grid gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                                Penjelasan
                                <textarea v-model="value.desc" required maxlength="1000" rows="2" />
                            </label>
                        </div>
                    </div>
                    <p v-if="!aboutValuesList.length" role="status" class="text-sm text-slate-600 dark:text-slate-300">Belum ada nilai brand. Bagian ini tidak akan ditampilkan di storefront.</p>
                </section>

                <section class="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-white/10 dark:bg-surface-850 sm:p-6" aria-labelledby="about-cta-title">
                    <div>
                        <h3 id="about-cta-title" class="text-base font-bold text-slate-900 dark:text-slate-100">Tombol ajakan bertindak</h3>
                        <p class="mt-1 text-sm text-slate-600 dark:text-slate-300">Tujuan dibatasi ke halaman internal toko.</p>
                    </div>
                    <div class="grid gap-4 sm:grid-cols-2">
                        <label class="grid gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                            Teks tombol
                            <input v-model="brandStoryForm.cta_text" maxlength="80" />
                        </label>
                        <label class="grid gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                            Tujuan tombol
                            <select v-model="brandStoryForm.cta_target">
                                <option value="/products">Koleksi produk</option>
                                <option value="/faq">Pertanyaan umum</option>
                                <option value="/links">Tautan toko</option>
                            </select>
                        </label>
                    </div>
                </section>

                <p v-if="aboutError" role="alert" class="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200">{{ aboutError }}</p>

                <section class="grid gap-3 rounded-2xl border border-primary-200 bg-primary-50/50 p-5 dark:border-primary-400/20 dark:bg-primary-900/20 sm:p-6" aria-labelledby="about-preview-title">
                    <h3 id="about-preview-title" class="text-base font-bold text-slate-900 dark:text-slate-100">Pratinjau konten</h3>
                    <div class="rounded-xl bg-white p-4 dark:bg-surface-850">
                        <p class="text-xs font-bold uppercase tracking-wide text-primary-700 dark:text-primary-300">Tentang kami</p>
                        <h4 class="mt-2 text-xl font-bold text-slate-900 dark:text-slate-100">{{ brandStoryForm.title || form.brand_name || 'Tentang Kami' }}</h4>
                        <p v-if="brandStoryForm.subtitle" class="mt-1 text-sm font-semibold text-slate-600 dark:text-slate-300">{{ brandStoryForm.subtitle }}</p>
                        <p v-if="brandStoryForm.years_experience" class="mt-2 text-sm font-semibold text-primary-800 dark:text-primary-200">{{ brandStoryForm.years_experience }} pengalaman merangkai</p>
                        <p class="mt-3 whitespace-pre-line text-sm leading-6 text-slate-700 dark:text-slate-200">{{ brandStoryForm.story_p1 }}</p>
                        <p v-if="brandStoryForm.story_p2" class="mt-2 whitespace-pre-line text-sm leading-6 text-slate-700 dark:text-slate-200">{{ brandStoryForm.story_p2 }}</p>
                        <ul v-if="aboutValuesList.length" class="mt-4 grid gap-2 sm:grid-cols-2">
                            <li v-for="value in aboutValuesList" :key="value.title" class="rounded-lg border border-slate-200 p-3 dark:border-white/10">
                                <strong class="block text-sm text-slate-900 dark:text-slate-100">{{ value.title || 'Nama nilai' }}</strong>
                                <span class="mt-1 block text-sm text-slate-600 dark:text-slate-300">{{ value.desc || 'Penjelasan nilai' }}</span>
                            </li>
                        </ul>
                        <span class="mt-4 inline-flex min-h-11 items-center rounded-xl bg-primary-950 px-4 py-2 text-sm font-bold text-white">{{ brandStoryForm.cta_text || 'Lihat koleksi' }}</span>
                    </div>
                </section>

                <MediaPicker :show="mediaPickerOpen" accept="image/*" @select="selectAboutImage" @close="mediaPickerOpen = false" />
            </div>

            <!-- ==================== TAB: OPTIMASI SEO & AI SEARCH ==================== -->
            <div v-if="activeTab === 'seo'" class="space-y-6">
                <section class="bg-white rounded-xl p-5 grid gap-4 seo-fields">
                    <h2 class="font-bold text-lg">SEO per halaman</h2>
                    <label>Halaman
                      <select v-model="pageKey"><option v-for="(label,key) in pages" :key="key" :value="key">{{ label }}</option></select>
                    </label>
                    <SeoEditor scope="page" :target="pageKey" :fallback="pages[pageKey]" :description="form.seo_meta_description" />
                    <h2 class="font-bold text-lg">Kebijakan di halaman produk</h2>
                    <p>Aktifkan hanya jika berlaku untuk seluruh katalog dan sesuai tarif checkout serta halaman retur. Informasi ini juga dibaca mesin pencari.</p>
                    <label><input type="checkbox" :checked="!!merchant.shipping" @change="merchant.shipping=merchant.shipping?undefined:{region:'',cost:0,days:1}"> Tarif pengiriman tetap</label>
                    <template v-if="merchant.shipping">
                      <label>Wilayah tujuan<input v-model.trim="merchant.shipping.region" required maxlength="100"></label>
                      <label>Ongkos kirim (Rp)<input v-model.number="merchant.shipping.cost" required min="0" type="number"></label>
                      <label>Lama perjalanan maksimal (hari)<input v-model.number="merchant.shipping.days" type="number" min="1" required></label>
                    </template>
                    <label><input type="checkbox" :checked="!!merchant.returns" @change="merchant.returns=merchant.returns?undefined:{days:1}"> Batas waktu retur</label>
                    <label v-if="merchant.returns">Jumlah hari sejak diterima<input v-model.number="merchant.returns.days" type="number" min="1" required></label>
                    <h2 class="font-bold text-lg">Pengaturan global dan crawler</h2>
                    <label>Pola judul <input v-model="form.seo_title_pattern" placeholder="{title} — {brand}" /></label>
                    <label>Kata kunci <input v-model="form.seo_meta_keywords" /></label>
                    <label>Kode verifikasi Google <input v-model="form.seo_google_verification" /></label>
                    <label>Kode verifikasi Bing <input v-model="form.seo_bing_verification" /></label>
                    <label>Indeks situs
                      <select v-model="form.seo_robots_directive">
                        <option>index, follow</option><option>noindex, follow</option><option>noindex, nofollow</option>
                      </select>
                    </label>
                    <label>Pelatihan GPTBot
                      <select v-model="form.seo_training"><option value="allow">Izinkan</option><option value="disallow">Tolak</option></select>
                    </label>
                    <label>Ringkasan untuk llms.txt <textarea v-model="form.seo_llms_summary" maxlength="5000" /></label>
                    <h2 class="font-bold text-lg">Profil toko dan area layanan</h2>
                    <p>Isi sesuai lokasi yang diverifikasi. Alamat lengkap dan kontak mengikuti tab toko.</p>
                    <label>Kota atau kabupaten <input v-model="profile.locality" /></label>
                    <label>Provinsi <input v-model="profile.province" /></label>
                    <label>Kode pos <input v-model="profile.postal_code" /></label>
                    <label>Lintang <input v-model.number="profile.latitude" type="number" step="any" min="-90" max="90" /></label>
                    <label>Bujur <input v-model.number="profile.longitude" type="number" step="any" min="-180" max="180" /></label>
                    <label>URL peta HTTPS <input v-model="profile.maps" /></label>
                    <label>Area layanan, pisahkan dengan koma <input v-model="areas" /></label>
                    <div class="flex flex-wrap gap-3">
                      <label v-for="(day,k) in days" :key="k"><input v-model="profile.days" type="checkbox" :value="k" /> {{ day }}</label>
                    </div>
                    <label>Buka WIB <input type="time" v-model="profile.opens" /></label>
                    <label>Tutup WIB <input type="time" v-model="profile.closes" /></label>
                    <details>
                      <summary class="cursor-pointer font-bold">Jam berbeda per hari</summary>
                      <p>Jika terisi, daftar ini menggantikan jadwal umum di atas. Masukkan semua hari buka tanpa duplikasi.</p>
                      <div v-for="(slot,i) in profile.schedule" :key="i" class="flex gap-3 flex-wrap">
                        <label>Hari <select v-model="slot.day"><option v-for="(label,day) in days" :key="day" :value="day">{{ label }}</option></select></label>
                        <label>Buka <input type="time" v-model="slot.opens" /></label>
                        <label>Tutup <input type="time" v-model="slot.closes" /></label>
                        <button type="button" @click="profile.schedule.splice(i,1)">Hapus</button>
                      </div>
                      <button type="button" v-if="profile.schedule.length<7" class="p-3 underline" @click="profile.schedule.push({day:'',opens:'',closes:''})">Tambah hari</button>
                    </details>
                </section>
                <!-- Meta SEO -->
                <div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-8 space-y-6">
                    <div>
                        <h2 class="text-base font-bold text-gray-900 flex items-center gap-2">
                            <Globe class="w-5 h-5 text-rose-600" />
                            Metadata Search Engine &amp; OpenGraph
                        </h2>
                        <p class="text-xs text-gray-500 mt-0.5">Konfigurasi tag meta title, description, dan gambar preview tautan di Google, WhatsApp, dan Facebook.</p>
                    </div>

                    <div class="space-y-4 pt-1">
                        <div>
                            <div class="flex items-center justify-between mb-1">
                                <label class="text-xs font-bold text-gray-700">SEO Meta Title (Judul Website)</label>
                                <span class="text-[11px] font-mono" :class="titleCharCount > 60 ? 'text-amber-600 font-bold' : 'text-gray-400'">
                                    {{ titleCharCount }}/60 Karakter
                                </span>
                            </div>
                            <input
                                v-model="form.seo_meta_title"
                                type="text"
                                placeholder="HappyBouquet — Toko Buket Bunga Mewah"
                                class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 text-sm outline-none transition-all"
                            />
                        </div>

                        <div>
                            <div class="flex items-center justify-between mb-1">
                                <label class="text-xs font-bold text-gray-700">SEO Meta Description (Deskripsi Cuplikan)</label>
                                <span class="text-[11px] font-mono" :class="descCharCount > 160 ? 'text-amber-600 font-bold' : 'text-gray-400'">
                                    {{ descCharCount }}/160 Karakter
                                </span>
                            </div>
                            <textarea
                                v-model="form.seo_meta_description"
                                rows="3"
                                placeholder="Deskripsi toko bunga artisan..."
                                class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 text-sm outline-none transition-all resize-none"
                            ></textarea>
                        </div>

                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label class="block text-xs font-bold text-gray-700 mb-1">Canonical URL Utama</label>
                                <input
                                    v-model="form.seo_canonical_url"
                                    type="text"
                                    placeholder="https://happybouquet.web.id"
                                    class="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-rose-500"
                                />
                            </div>
                            <div>
                                <label class="block text-xs font-bold text-gray-700 mb-1">OpenGraph Preview Image URL</label>
                                <input
                                    v-model="form.seo_og_image"
                                    type="text"
                                    placeholder="https://happybouquet.web.id/default.png"
                                    class="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-rose-500"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Live SERP Simulator -->
                <div class="bg-gray-900 text-white rounded-2xl p-6 md:p-8 space-y-6">
                    <div class="flex items-center justify-between border-b border-gray-800 pb-3">
                        <div class="flex items-center gap-2">
                            <Sparkles class="w-5 h-5 text-amber-400" />
                            <h3 class="text-sm font-bold text-gray-100">Simulasi Tampilan Pencarian (Live SERP Preview)</h3>
                        </div>
                        <span class="text-[11px] text-gray-400">Pembaruan Real-Time</span>
                    </div>

                    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <!-- Google SERP Card -->
                        <div class="bg-white rounded-xl p-4 text-gray-900 shadow-md">
                            <span class="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-2 flex items-center gap-1">
                                <Search class="w-3.5 h-3.5 text-blue-500" /> Google Search Result Snippet
                            </span>
                            <div class="space-y-1">
                                <div class="flex items-center gap-2 text-xs text-gray-500">
                                    <span class="w-4 h-4 rounded-full bg-rose-600 text-white text-[9px] font-bold flex items-center justify-center">HB</span>
                                    <span class="truncate">{{ previewUrl }}</span>
                                </div>
                                <h4 class="text-base font-medium text-blue-700 hover:underline leading-snug line-clamp-1 cursor-pointer">
                                    {{ previewTitle }}
                                </h4>
                                <p class="text-xs text-gray-600 line-clamp-2 leading-relaxed">
                                    {{ previewDesc }}
                                </p>
                            </div>
                        </div>

                        <!-- WhatsApp Share Card -->
                        <div class="bg-[#1f2c34] rounded-xl p-4 text-white shadow-md border border-[#2a3942]">
                            <span class="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block mb-2 flex items-center gap-1">
                                <Share2 class="w-3.5 h-3.5 text-emerald-400" /> WhatsApp Link Bubble Preview
                            </span>
                            <div class="rounded-lg bg-[#111b21] overflow-hidden border border-[#222e35]">
                                <div class="w-full h-28 bg-[#1f2c34] overflow-hidden flex items-center justify-center relative">
                                    <img :src="previewImg" :alt="previewTitle" class="w-full h-full object-cover" @error="(e: any) => e.target.src = '/default.png'" />
                                    <div class="absolute bottom-1 right-2 px-1.5 py-0.5 rounded bg-black/60 text-[10px] text-gray-300">happybouquet.web.id</div>
                                </div>
                                <div class="p-3 space-y-1 bg-[#111b21]">
                                    <h5 class="text-xs font-bold text-gray-100 line-clamp-1">{{ previewTitle }}</h5>
                                    <p class="text-[11px] text-gray-400 line-clamp-2">{{ previewDesc }}</p>
                                    <span class="text-[10px] text-gray-500 block pt-1 font-mono">happybouquet.web.id</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

        </div>
        </div>
        </div>
    </div>
</template>

<style scoped>
.settings-page :deep(input:not([type="checkbox"]):not([type="radio"])),
.settings-page :deep(select),
.settings-page :deep(textarea) {
  width: 100%;
  min-height: 2.75rem;
  border: 1px solid #d4cbb9;
  border-radius: .75rem;
  background-color: #fff;
  color: #181818;
  padding: .65rem .8rem;
  font-size: .875rem;
  line-height: 1.5;
  transition: border-color .15s ease, box-shadow .15s ease;
}

.settings-page :deep(textarea) {
  min-height: 5rem;
  resize: vertical;
}

.settings-page :deep(input[type="checkbox"]),
.settings-page :deep(input[type="radio"]) {
  min-width: 1.25rem;
  min-height: 1.25rem;
  accent-color: #85600e;
}

.settings-page :deep(input:focus-visible),
.settings-page :deep(select:focus-visible),
.settings-page :deep(textarea:focus-visible) {
  border-color: #85600e;
  outline: 2px solid #85600e;
  outline-offset: 2px;
  box-shadow: 0 0 0 3px rgb(212 175 55 / 18%);
}

.settings-page :deep(input:disabled),
.settings-page :deep(select:disabled),
.settings-page :deep(textarea:disabled) {
  cursor: not-allowed;
  background-color: #f3efe6;
  color: #706b62;
}

.dark .settings-page :deep(input:not([type="checkbox"]):not([type="radio"])),
.dark .settings-page :deep(select),
.dark .settings-page :deep(textarea) {
  border-color: rgb(255 255 255 / 16%);
  background-color: #2b2a26;
  color: #faf8f4;
  color-scheme: dark;
}

.dark .settings-page :deep(input:disabled),
.dark .settings-page :deep(select:disabled),
.dark .settings-page :deep(textarea:disabled) {
  background-color: #22211e;
  color: #a8a29e;
}

.seo-fields input:not([type="checkbox"]), .seo-fields select, .seo-fields textarea {
  display:block;width:100%;padding:.6rem;border:1px solid #94a3b8;border-radius:.6rem;
}
</style>
