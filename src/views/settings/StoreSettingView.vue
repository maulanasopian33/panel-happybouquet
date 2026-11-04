<script setup lang="ts">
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
const brandStoryForm = ref<any>({
    title: 'Lebih dari Sekadar Buket Bunga.',
    subtitle: 'Seni di Balik Setiap Kelopak',
    story_p1: 'Didirikan pada tahun 2020 di jantung kota Jakarta, HappyBouquet lahir dari keinginan untuk mengubah cara kita merayakan momen penting.',
    story_p2: 'Kami bekerja sama langsung dengan kebun bunga lokal dan internasional terbaik untuk memastikan hanya bunga peraih penghargaan yang sampai di depan pintu Anda.',
    years_experience: '4+'
});

onMounted(async () => {
    await fetchSettings();
    form.value = {
        ...settings.value,
        seo_meta_title: settings.value.seo_meta_title || 'HappyBouquet — Toko Buket Bunga Mewah & Rangkaian Segar Jakarta',
        seo_meta_description: settings.value.seo_meta_description || 'Toko bunga artisan Jakarta. Spesialis buket mawar Ekuador, bloom box velvet, buket wisuda & pesanan custom.',
        seo_canonical_url: settings.value.seo_canonical_url || 'https://happybouquet.web.id',
        seo_og_image: settings.value.seo_og_image || 'https://happybouquet.web.id/default.png',
        seo_robots_directive: settings.value.seo_robots_directive || 'index, follow',
    };

    // Inisialisasi list dinamis dari settings DB
    shippingList.value = safeParse(settings.value.shipping_options, [
        { id: 1, name: 'Pengiriman Standar', description: 'Estimasi tiba dalam 3-5 hari kerja.', cost: 15000, is_active: true, eta: '3-5 hari' },
        { id: 2, name: 'Pengiriman Express', description: 'Priority shipping, tiba dalam 1-2 hari.', cost: 30000, is_active: true, eta: '1-2 hari' }
    ]);

    bankList.value = safeParse(settings.value.store_bank_accounts, [
        { bank_name: 'BCA', account_number: '8831234567', account_holder: 'PT Happy Bouquet Indonesia', is_active: true },
        { bank_name: 'Mandiri', account_number: '1370012345678', account_holder: 'PT Happy Bouquet Indonesia', is_active: true },
        { bank_name: 'QRIS', account_number: 'QRIS All Payment', account_holder: 'HappyBouquet Atelier', is_active: true }
    ]);

    testimonialsList.value = safeParse(settings.value.home_testimonials, [
        { text: 'Buket mawarnya luar biasa segar dan harum tahan sampai 6 hari di vas! Kartu wax seal-nya premium banget.', name: 'Raka Aditya', location: 'Kebayoran Baru, Jakarta Selatan', tag: 'Anniversary' },
        { text: 'Pesan jam 10 pagi minta dikirim jam 13.00 ke Balairung UI, beneran sampai tepat waktu dengan bunga mekar sempurna.', name: 'Siti Nurhaliza', location: 'Depok, Jawa Barat', tag: 'Wisuda' },
        { text: 'Florist-nya ramah diajak konsultasi via WhatsApp. Warnanya disesuaikan sama dress wisuda pacar saya.', name: 'Dedi Setiawan', location: 'Bandung Wetan, Bandung', tag: 'Gift Box' }
    ]);

    trustStatsList.value = safeParse(settings.value.home_trust_stats, [
        { value: '500+', label: 'Pelanggan Puas', icon: 'ph:flowers-bold' },
        { value: '4.9★', label: 'Rating Rata-rata', icon: 'ph:star-fill' },
        { value: '2h', label: 'Estimasi Kirim', icon: 'ph:clock-fill' }
    ]);

    faqsList.value = safeParse(settings.value.store_faqs, [
        { q: 'Bagaimana cara merawat bunga agar tetap segar?', a: 'Potong batang miring 45 derajat setiap 2 hari, gunakan air bersih sejuk, dan hindari sinar matahari langsung atau hembusan AC secara konstan.' },
        { q: 'Apakah bisa meminta waktu pengiriman spesifik?', a: 'Bisa. Sampaikan slot waktu yang diinginkan saat pemesanan, atau hubungi Concierge WhatsApp kami.' },
        { q: 'Bagaimana prosedur klaim garansi jika bunga layu saat diterima?', a: 'Kirimkan foto buket saat pertama tiba melalui WhatsApp dalam 3 jam setelah paket diterima. Tim kami akan mengganti buket tanpa biaya.' }
    ]);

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
    bankList.value.push({ bank_name: 'BCA', account_number: '', account_holder: 'PT Happy Bouquet Indonesia', is_active: true });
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
    { key: 'address', label: 'Alamat Atelier / Toko Fisik', placeholder: 'Jl. Senopati No. 42, Kebayoran Baru, Jakarta Selatan', textarea: true },
    { key: 'hours', label: 'Jam Operasional Toko', placeholder: 'Buka Setiap Hari: 08:00 - 21:00 WIB' },
    { key: 'instagram_url', label: 'Tautan Akun Instagram', placeholder: 'https://instagram.com/happybouquet.id' },
    { key: 'tiktok_url', label: 'Tautan Akun TikTok', placeholder: 'https://tiktok.com/@happybouquet.id' },
    { key: 'shopee_url', label: 'Link Toko Shopee (Opsional)', placeholder: 'https://shopee.co.id/happybouquet' },
    { key: 'tiktok_shop_url', label: 'Link Toko TikTok Shop (Opsional)', placeholder: 'https://shop.tiktok.com/@happybouquet.id' },
];

// SERP Preview
const previewTitle = computed(() => form.value.seo_meta_title || 'HappyBouquet — Toko Buket Bunga Mewah & Rangkaian Segar Jakarta');
const previewDesc = computed(() => form.value.seo_meta_description || 'Toko bunga artisan Jakarta. Spesialis buket mawar Ekuador, bloom box velvet, buket wisuda & pesanan custom.');
const previewUrl = computed(() => form.value.seo_canonical_url || 'https://happybouquet.web.id');
const previewImg = computed(() => form.value.seo_og_image || 'https://happybouquet.web.id/default.png');
const titleCharCount = computed(() => (form.value.seo_meta_title || '').length);
const descCharCount = computed(() => (form.value.seo_meta_description || '').length);

const handleSave = async () => {
    saved.value = false;
    try {
        const payload: Partial<StoreSettings> = {
            ...form.value,
            shipping_options: JSON.stringify(shippingList.value),
            store_bank_accounts: JSON.stringify(bankList.value),
            home_testimonials: JSON.stringify(testimonialsList.value),
            home_trust_stats: JSON.stringify(trustStatsList.value),
            store_faqs: JSON.stringify(faqsList.value),
            about_brand_story: JSON.stringify(brandStoryForm.value),
        };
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
                    :disabled="saving"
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
                                        v-model.number="ship.cost"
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
                                        placeholder="Jakarta Selatan"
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
                                placeholder="HappyBouquet — Toko Buket Bunga Mewah Jakarta"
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
                                placeholder="Deskripsi toko bunga artisan Jakarta..."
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
