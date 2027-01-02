<script setup lang="ts">
import SeoEditor from '@/components/SeoEditor.vue'
import { ref, computed, onMounted } from 'vue';
import { useSetting, type StoreSettings } from '@/composables/useSetting';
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
    Award
} from 'lucide-vue-next';

const { settings, loading, saving, error, fetchSettings, saveSettings } = useSetting();

const activeTab = ref<'store' | 'shipping' | 'home' | 'cms' | 'seo'>('store');
const form = ref<Partial<StoreSettings>>({});
const saved = ref(false);
const merchant=ref<{shipping?:{region:string;cost:number;days:number};returns?:{days:number}}>({})
const profile = ref<any>({days:[], schedule:[]})
const policyDates = ref<Record<string,string>>({})
const policies = [
  { id:'shipping', field:'page_shipping_content', label:'Pengiriman' },
  { id:'returns', field:'page_returns_content', label:'Pengembalian dan penggantian' },
  { id:'privacy', field:'page_privacy_content', label:'Privasi' },
  { id:'terms', field:'page_terms_content', label:'Ketentuan layanan' },
] as const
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
const faqsList = ref<any[]>([]);
const brandStoryForm = ref<any>({})
const methods = ref<any[]>([])
const slots = ['Pagi (09.00–12.00)', 'Siang (13.00–16.00)', 'Sore (17.00–20.00)']
const rules = ref({ capacity:[0,0,0], disabled:[] as string[], cutoff:'' })
const holidays = ref('')
function addMethod() {
  methods.value.push({id:crypto.randomUUID(), name:'', rate:1, is_active:true})
}
onMounted(async () => {
    await fetchSettings();
    form.value = { seo_training:'allow',seo_robots_directive:'index, follow', ...settings.value };
    policyDates.value = safeParse(settings.value.policy_dates,{})
    merchant.value=safeParse(settings.value.seo_merchant,{})
    Object.assign(profile.value, safeParse(settings.value.seo_profile, {}))
    areas.value = (profile.value.areas || []).join(', ')
    const delivery = safeParse<any>(settings.value.delivery_rules, {})
    Object.assign(rules.value, delivery)
    holidays.value = (delivery.holidays || []).join(', ')
    methods.value = safeParse<any[]>(settings.value.payment_methods_config, [{id:'full_payment',name:'Pembayaran penuh',rate:1,is_active:true}])
    shippingList.value = safeParse(settings.value.shipping_options, [])
    bankList.value = safeParse(settings.value.store_bank_accounts, [])
    testimonialsList.value = safeParse(settings.value.home_testimonials, [])
    trustStatsList.value = safeParse(settings.value.home_trust_stats, [])
    faqsList.value = safeParse(settings.value.store_faqs, [])
    brandStoryForm.value = safeParse(settings.value.about_brand_story, brandStoryForm.value);
});

// Aksi Item List
const addShipping = () => {
    shippingList.value.push({ id: Date.now(), name: 'Opsi Pengiriman Baru', description: 'Estimasi pengantaran...', cost: 20000, is_active: true, eta: '1 hari' });
};
const removeShipping = (index: number) => {
    shippingList.value.splice(index, 1);
};

const addBank = () => {
    bankList.value.push({ bank_name: 'BCA', account_number: '', account_holder: '', is_active: true });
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

const addFaq = () => {
    faqsList.value.push({ q: 'Pertanyaan baru?', a: 'Jawaban penjelasan untuk pelanggan...' });
};
const removeFaq = (index: number) => {
    faqsList.value.splice(index, 1);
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

const handleSave = async () => {
    saved.value = false;
    try {
        if (activeTab.value === 'seo') {
          form.value.seo_merchant = JSON.stringify(merchant.value)
          form.value.seo_profile = JSON.stringify({
            ...Object.fromEntries(Object.entries(profile.value).filter(([,value])=>value!=='')),
            areas:areas.value.split(',').map(s=>s.trim()).filter(Boolean),
          })
        }
        const editable = Object.entries(form.value).filter(([key]) => activeTab.value === 'seo'
          ? key.startsWith('seo_') : storeFields.some(f=>f.key===key))
        const payload: Partial<StoreSettings> = activeTab.value === 'shipping' ? {
            shipping_options: JSON.stringify(shippingList.value.map(s => ({ ...s, cost:s.pickup ? 0 : s.cost }))),
            delivery_rules: JSON.stringify({ ...rules.value, cutoff:rules.value.cutoff || undefined,
                holidays: holidays.value.split(',').map(d => d.trim()).filter(Boolean) }),
            payment_methods_config: JSON.stringify(methods.value),
            store_bank_accounts: JSON.stringify(bankList.value),
        } : activeTab.value === 'home' ? {
            home_testimonials: JSON.stringify(testimonialsList.value),
            home_trust_stats: JSON.stringify(trustStatsList.value),
        } : activeTab.value === 'cms' ? {
            store_faqs: JSON.stringify(faqsList.value),
            about_brand_story: JSON.stringify(brandStoryForm.value),
            ...Object.fromEntries(policies.map(p=>[p.field,form.value[p.field]])),
            policy_dates: JSON.stringify(Object.fromEntries(Object.entries(policyDates.value).filter(([,v])=>v))),
        } : Object.fromEntries(editable)
        await saveSettings(payload);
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
    <div class="p-6 max-w-6xl mx-auto pb-24">
        <!-- Header -->
        <div class="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
            <div>
                <h1 class="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <Store class="w-6 h-6 text-rose-600" />
                    Manajemen Pengaturan Toko &amp; CMS
                </h1>
                <p class="text-gray-500 mt-1 text-sm">Kelola profil toko, tarif ongkir checkout, rekening bank, konten beranda, FAQ, hingga optimasi SEO secara dinamis.</p>
            </div>

            <div class="flex items-center gap-3">
                <button
                    @click="handleSave"
                    :disabled="saving || loading"
                    class="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-2 shadow-sm shadow-rose-200 transition-all disabled:opacity-50"
                >
                    <Save class="w-4 h-4" />
                    <span>{{ saving ? 'Menyimpan...' : 'Simpan Pengaturan' }}</span>
                </button>
            </div>
        </div>

        <!-- 5 Tab Switcher -->
        <div class="flex flex-wrap items-center gap-2 p-1.5 bg-gray-100 rounded-2xl border border-gray-200 mb-6">
            <button
                @click="activeTab = 'store'"
                class="px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                :class="activeTab === 'store' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-800'"
            >
                <Store class="w-3.5 h-3.5" />
                <span>1. Profil Toko</span>
            </button>
            <button
                @click="activeTab = 'shipping'"
                class="px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                :class="activeTab === 'shipping' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-800'"
            >
                <Truck class="w-3.5 h-3.5" />
                <span>2. Pengiriman &amp; Bank</span>
            </button>
            <button
                @click="activeTab = 'home'"
                class="px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                :class="activeTab === 'home' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-800'"
            >
                <Sparkles class="w-3.5 h-3.5" />
                <span>3. Konten Beranda</span>
            </button>
            <button
                @click="activeTab = 'cms'"
                class="px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                :class="activeTab === 'cms' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-800'"
            >
                <FileText class="w-3.5 h-3.5" />
                <span>4. CMS Halaman &amp; FAQ</span>
            </button>
            <button
                @click="activeTab = 'seo'"
                class="px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                :class="activeTab === 'seo' ? 'bg-rose-600 text-white shadow-sm shadow-rose-200' : 'text-gray-500 hover:text-gray-800'"
            >
                <Globe class="w-3.5 h-3.5" />
                <span>5. SEO &amp; Mesin Pencari</span>
            </button>
        </div>

        <!-- Alert Error & Success -->
        <div v-if="error" class="mb-4 p-4 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm font-bold">
            {{ error }}
        </div>
        <div v-if="saved" class="mb-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-bold flex items-center gap-2">
            <CheckCircle2 class="w-5 h-5 text-emerald-600" /> Pengaturan berhasil disimpan dan langsung aktif di storefront &amp; search engine.
        </div>

        <!-- Loading -->
        <div v-if="loading" class="py-16 text-center text-gray-500 bg-white rounded-2xl border border-gray-100 shadow-sm">
            <div class="animate-spin w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full mx-auto mb-3"></div>
            Memuat data pengaturan...
        </div>

        <!-- Content Area -->
        <div v-else class="space-y-6">
            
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
            <div v-if="activeTab === 'shipping'" class="space-y-6">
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
                        <label>Bagian awal (1 = 100%) <input type="number" min="0.0001" max="1" step="0.0001" class="border p-2 rounded-lg" v-model.number="method.rate" /></label>
                        <label><input type="checkbox" v-model="method.is_active" /> Aktif</label>
                        <button @click="methods.splice(i,1)">Hapus</button>
                    </div>
                    <button class="text-rose-700 font-bold" @click="addMethod">+ Tambah metode</button>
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
                <div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-8 space-y-6">
                    <div class="flex items-center justify-between border-b border-gray-100 pb-4">
                        <div>
                            <h2 class="text-base font-bold text-gray-900 flex items-center gap-2">
                                <CreditCard class="w-5 h-5 text-rose-600" />
                                Rekening Bank &amp; Metode Pembayaran
                            </h2>
                            <p class="text-xs text-gray-500 mt-0.5">Daftar rekening tujuan transfer yang tampil pada footer dan petunjuk pembayaran.</p>
                        </div>
                        <button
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
                            <button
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

            <!-- ==================== TAB 4: CMS HALAMAN & FAQ ==================== -->
            <div v-if="activeTab === 'cms'" class="space-y-6">
                <section class="p-5 rounded-xl bg-white grid gap-4">
                  <h2 class="font-bold text-lg">Isi dan tanggal berlaku kebijakan</h2>
                  <p>Hanya isi tanggal yang sudah disetujui toko. Teks kosong memakai isi bawaan. Periksa janji kompensasi dan tenggat sebelum mengaktifkan indeks pengembalian.</p>
                  <details v-for="policy in policies" :key="policy.id">
                    <summary class="font-bold cursor-pointer">{{ policy.label }}</summary>
                    <label>Tanggal berlaku <input type="date" v-model="policyDates[policy.id]" class="p-2 border rounded-lg" /></label>
                    <label class="block">Isi halaman <textarea v-model="form[policy.field]" class="border w-full p-2 rounded-lg" rows="8" maxlength="15000" /></label>
                  </details>
                </section>
                <!-- FAQ Accordion List -->
                <div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-8 space-y-6">
                    <div class="flex items-center justify-between border-b border-gray-100 pb-4">
                        <div>
                            <h2 class="text-base font-bold text-gray-900 flex items-center gap-2">
                                <HelpCircle class="w-5 h-5 text-rose-600" />
                                Pertanyaan Umum (FAQ) Toko
                            </h2>
                            <p class="text-xs text-gray-500 mt-0.5">Pertanyaan yang sering diajukan pelanggan, otomatis disinkronkan ke Structured Data Google.</p>
                        </div>
                        <button
                            @click="addFaq"
                            class="px-3.5 py-1.5 rounded-xl bg-gray-100 hover:bg-rose-50 hover:text-rose-600 text-gray-700 text-xs font-bold transition-all flex items-center gap-1.5"
                        >
                            <Plus class="w-3.5 h-3.5" />
                            <span>Tambah FAQ</span>
                        </button>
                    </div>

                    <div class="space-y-3">
                        <div
                            v-for="(faq, idx) in faqsList"
                            :key="idx"
                            class="p-4 rounded-xl border border-gray-200/80 bg-gray-50/50 space-y-2.5"
                        >
                            <div class="flex items-center justify-between">
                                <span class="text-xs font-bold text-rose-600 uppercase tracking-wider">FAQ #{{ idx + 1 }}</span>
                                <button
                                    @click="removeFaq(idx)"
                                    class="text-gray-400 hover:text-red-600 p-1 rounded-lg hover:bg-red-50 transition-colors"
                                >
                                    <Trash2 class="w-4 h-4" />
                                </button>
                            </div>
                            <div>
                                <label class="block text-xs font-bold text-gray-600 mb-1">Pertanyaan</label>
                                <input
                                    v-model="faq.q"
                                    type="text"
                                    placeholder="Pertanyaan pelanggan..."
                                    class="w-full px-3 py-2 rounded-lg bg-white border border-gray-200 text-xs font-bold outline-none focus:border-rose-500"
                                />
                            </div>
                            <div>
                                <label class="block text-xs font-bold text-gray-600 mb-1">Jawaban Penjelasan</label>
                                <textarea
                                    v-model="faq.a"
                                    rows="2"
                                    placeholder="Jawaban penjelasan..."
                                    class="w-full px-3 py-2 rounded-lg bg-white border border-gray-200 text-xs outline-none focus:border-rose-500 resize-none"
                                ></textarea>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Tentang Kami (About Brand Story) -->
                <div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-8 space-y-5">
                    <div>
                        <h2 class="text-base font-bold text-gray-900 flex items-center gap-2">
                            <FileText class="w-5 h-5 text-rose-600" />
                            Cerita Brand &amp; Sejarah (/about)
                        </h2>
                        <p class="text-xs text-gray-500 mt-0.5">Konten yang tampil pada halaman Tentang Kami (/about).</p>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label class="block text-xs font-bold text-gray-700 mb-1">Judul Utama Halaman</label>
                            <input
                                v-model="brandStoryForm.title"
                                type="text"
                                class="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs outline-none focus:border-rose-500 font-bold"
                            />
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-gray-700 mb-1">Pengalaman (Tahun)</label>
                            <input
                                v-model="brandStoryForm.years_experience"
                                type="text"
                                placeholder="4+"
                                class="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs outline-none focus:border-rose-500"
                            />
                        </div>
                    </div>

                    <div>
                        <label class="block text-xs font-bold text-gray-700 mb-1">Paragraf Pembuka Sejarah</label>
                        <textarea
                            v-model="brandStoryForm.story_p1"
                            rows="3"
                            class="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs outline-none focus:border-rose-500 resize-none"
                        ></textarea>
                    </div>

                    <div>
                        <label class="block text-xs font-bold text-gray-700 mb-1">Paragraf Lanjutan</label>
                        <textarea
                            v-model="brandStoryForm.story_p2"
                            rows="2"
                            class="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs outline-none focus:border-rose-500 resize-none"
                        ></textarea>
                    </div>
                </div>
            </div>

            <!-- ==================== TAB 5: OPTIMASI SEO & AI SEARCH ==================== -->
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
</template>

<style scoped>
.seo-fields input:not([type="checkbox"]), .seo-fields select, .seo-fields textarea {
  display:block;width:100%;padding:.6rem;border:1px solid #94a3b8;border-radius:.6rem;
}
</style>
