<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useSetting, type StoreSettings } from '@/composables/useSetting';
import { Save, Store, Globe, Search, Share2, Bot, Sparkles, CheckCircle2 } from 'lucide-vue-next';

const { settings, loading, saving, error, fetchSettings, saveSettings } = useSetting();

const activeTab = ref<'store' | 'seo'>('store');
const form = ref<Partial<StoreSettings>>({});
const saved = ref(false);

onMounted(async () => {
    await fetchSettings();
    form.value = {
        ...settings.value,
        seo_meta_title: settings.value.seo_meta_title || 'HappyBouquet — Toko Buket Bunga Mewah & Rangkaian Segar Jakarta',
        seo_meta_description: settings.value.seo_meta_description || 'Toko bunga artisan Jakarta. Spesialis buket mawar Ekuador, bloom box velvet, buket wisuda & pesanan custom. Kirim hari ini (Same Day) bergaransi bunga tiba segar.',
        seo_canonical_url: settings.value.seo_canonical_url || 'https://happybouquet.web.id',
        seo_og_image: settings.value.seo_og_image || 'https://happybouquet.web.id/default.png',
        seo_robots_directive: settings.value.seo_robots_directive || 'index, follow',
    };
});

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

// SERP Preview Computations
const previewTitle = computed(() => form.value.seo_meta_title || 'HappyBouquet — Toko Buket Bunga Mewah & Rangkaian Segar Jakarta');
const previewDesc = computed(() => form.value.seo_meta_description || 'Toko bunga artisan Jakarta. Spesialis buket mawar Ekuador, bloom box velvet, buket wisuda & pesanan custom.');
const previewUrl = computed(() => form.value.seo_canonical_url || 'https://happybouquet.web.id');
const previewImg = computed(() => form.value.seo_og_image || 'https://happybouquet.web.id/default.png');

const titleCharCount = computed(() => (form.value.seo_meta_title || '').length);
const descCharCount = computed(() => (form.value.seo_meta_description || '').length);

const handleSave = async () => {
    saved.value = false;
    try {
        await saveSettings(form.value);
        saved.value = true;
        setTimeout(() => {
            saved.value = false;
        }, 4000);
    } catch {
        // error sudah terisi di state `error`
    }
};
</script>

<template>
    <div class="p-6 max-w-5xl mx-auto pb-24">
        <!-- Header -->
        <div class="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
            <div>
                <h1 class="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <Store class="w-6 h-6 text-rose-600" />
                    Pengaturan Toko &amp; SEO
                </h1>
                <p class="text-gray-500 mt-1 text-sm">Kelola identitas brand, kontak, integrasi sosial media, serta optimasi search engine (Google &amp; AI Search).</p>
            </div>

            <!-- Tab Switcher -->
            <div class="flex items-center gap-1.5 p-1 bg-gray-100 rounded-xl border border-gray-200 self-start md:self-auto">
                <button
                    @click="activeTab = 'store'"
                    class="px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2"
                    :class="activeTab === 'store' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-800'"
                >
                    <Store class="w-4 h-4" />
                    Profil &amp; Kontak Toko
                </button>
                <button
                    @click="activeTab = 'seo'"
                    class="px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2"
                    :class="activeTab === 'seo' ? 'bg-rose-600 text-white shadow-sm shadow-rose-200' : 'text-gray-500 hover:text-gray-800'"
                >
                    <Globe class="w-4 h-4" />
                    Optimasi SEO &amp; AI Search
                </button>
            </div>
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
                            <p v-if="f.hint" class="text-xs text-gray-400 mt-0.5">{{ f.hint }}</p>
                        </div>
                        <div class="md:col-span-2">
                            <textarea
                                v-if="f.textarea"
                                v-model="form[f.key]"
                                :placeholder="f.placeholder"
                                rows="2"
                                class="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none text-sm"
                            ></textarea>
                            <input
                                v-else
                                v-model="form[f.key]"
                                type="text"
                                :placeholder="f.placeholder"
                                class="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none text-sm"
                            >
                        </div>
                    </div>
                </div>

                <div class="flex justify-end pt-5 border-t border-gray-100">
                    <button
                        @click="handleSave"
                        :disabled="saving"
                        class="bg-rose-600 hover:bg-rose-700 text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-rose-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                        <div v-if="saving" class="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                        <Save v-else class="w-4 h-4" />
                        {{ saving ? 'Menyimpan...' : 'Simpan Profil Toko' }}
                    </button>
                </div>
            </div>

            <!-- ==================== TAB 2: OPTIMASI SEO & AI SEARCH ==================== -->
            <div v-else class="space-y-6">
                
                <!-- Main SEO Form -->
                <div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-8 space-y-6">
                    <div>
                        <h2 class="text-base font-bold text-gray-900 flex items-center gap-2">
                            <Search class="w-5 h-5 text-rose-600" />
                            Meta Tags &amp; Indeks Google Search
                        </h2>
                        <p class="text-xs text-gray-500 mt-0.5">Konfigurasi judul, deskripsi, dan kata kunci yang akan dibaca oleh crawler Google, Bing, dan media sosial.</p>
                    </div>

                    <div class="space-y-5 pt-2">
                        <!-- Meta Title -->
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-2 items-start">
                            <div class="pt-2">
                                <label class="block text-sm font-bold text-gray-700">Default Meta Title</label>
                                <p class="text-xs text-gray-400 mt-0.5">Judul utama halaman di Google SERP.</p>
                                <span class="inline-block mt-1 text-[11px] font-semibold px-2 py-0.5 rounded" :class="titleCharCount >= 40 && titleCharCount <= 65 ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'">
                                    {{ titleCharCount }}/60 Karakter
                                </span>
                            </div>
                            <div class="md:col-span-2">
                                <input
                                    v-model="form.seo_meta_title"
                                    type="text"
                                    placeholder="HappyBouquet — Toko Buket Bunga Mewah & Rangkaian Segar Jakarta"
                                    class="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none text-sm font-medium"
                                />
                            </div>
                        </div>

                        <!-- Meta Description -->
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-2 items-start">
                            <div class="pt-2">
                                <label class="block text-sm font-bold text-gray-700">Default Meta Description</label>
                                <p class="text-xs text-gray-400 mt-0.5">Ringkasan website di hasil pencarian.</p>
                                <span class="inline-block mt-1 text-[11px] font-semibold px-2 py-0.5 rounded" :class="descCharCount >= 130 && descCharCount <= 165 ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'">
                                    {{ descCharCount }}/160 Karakter
                                </span>
                            </div>
                            <div class="md:col-span-2">
                                <textarea
                                    v-model="form.seo_meta_description"
                                    rows="3"
                                    placeholder="Toko bunga artisan Jakarta. Spesialis buket mawar Ekuador, bloom box velvet, buket wisuda & pesanan custom..."
                                    class="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none text-sm leading-relaxed"
                                ></textarea>
                            </div>
                        </div>

                        <!-- Keywords -->
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-2 items-start">
                            <div class="pt-2">
                                <label class="block text-sm font-bold text-gray-700">Target Keywords</label>
                                <p class="text-xs text-gray-400 mt-0.5">Pisahkan kata kunci dengan tanda koma.</p>
                            </div>
                            <div class="md:col-span-2">
                                <input
                                    v-model="form.seo_meta_keywords"
                                    type="text"
                                    placeholder="buket bunga jakarta, florist jakarta, buket mawar ekuador, bloom box velvet"
                                    class="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none text-sm"
                                />
                            </div>
                        </div>

                        <!-- Canonical URL -->
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-2 items-start">
                            <div class="pt-2">
                                <label class="block text-sm font-bold text-gray-700">Canonical Base URL</label>
                                <p class="text-xs text-gray-400 mt-0.5">Domain resmi kanonikal website.</p>
                            </div>
                            <div class="md:col-span-2">
                                <input
                                    v-model="form.seo_canonical_url"
                                    type="url"
                                    placeholder="https://happybouquet.web.id"
                                    class="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none text-sm font-mono"
                                />
                            </div>
                        </div>

                        <!-- OG Image -->
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-2 items-start">
                            <div class="pt-2">
                                <label class="block text-sm font-bold text-gray-700">Social Share Image (OG Image)</label>
                                <p class="text-xs text-gray-400 mt-0.5">Gambar preview saat link dibagikan ke WhatsApp / Facebook / Twitter (1200x630 px).</p>
                            </div>
                            <div class="md:col-span-2 space-y-2">
                                <input
                                    v-model="form.seo_og_image"
                                    type="url"
                                    placeholder="https://happybouquet.web.id/default.png"
                                    class="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none text-sm"
                                />
                            </div>
                        </div>

                        <!-- Robots Directive -->
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-2 items-start">
                            <div class="pt-2">
                                <label class="block text-sm font-bold text-gray-700">Petunjuk Robot (Robots Tag)</label>
                                <p class="text-xs text-gray-400 mt-0.5">Kontrol izin pengindeksan mesin pencari.</p>
                            </div>
                            <div class="md:col-span-2">
                                <select
                                    v-model="form.seo_robots_directive"
                                    class="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none text-sm bg-white cursor-pointer"
                                >
                                    <option value="index, follow">index, follow (Rekomendasi: Izinkan Indeks & Ikuti Tautan)</option>
                                    <option value="noindex, nofollow">noindex, nofollow (Sembunyikan dari Google)</option>
                                </select>
                            </div>
                        </div>

                        <!-- Webmaster Verifications -->
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-2 items-start">
                            <div class="pt-2">
                                <label class="block text-sm font-bold text-gray-700">Verifikasi Webmaster</label>
                                <p class="text-xs text-gray-400 mt-0.5">Kode tag verifikasi kepemilikan situs.</p>
                            </div>
                            <div class="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <span class="text-[11px] font-bold text-gray-500 uppercase block mb-1">Google Search Console</span>
                                    <input
                                        v-model="form.seo_google_verification"
                                        type="text"
                                        placeholder="Kode google-site-verification"
                                        class="w-full px-3 py-2 border border-gray-200 rounded-xl focus:border-rose-500 outline-none text-xs"
                                    />
                                </div>
                                <div>
                                    <span class="text-[11px] font-bold text-gray-500 uppercase block mb-1">Bing Webmaster (msvalidate)</span>
                                    <input
                                        v-model="form.seo_bing_verification"
                                        type="text"
                                        placeholder="Kode msvalidate.01"
                                        class="w-full px-3 py-2 border border-gray-200 rounded-xl focus:border-rose-500 outline-none text-xs"
                                    />
                                </div>
                            </div>
                        </div>

                        <!-- LLM AI Search Optimization -->
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-2 items-start">
                            <div class="pt-2">
                                <label class="block text-sm font-bold text-gray-700 flex items-center gap-1.5">
                                    <Sparkles class="w-4 h-4 text-amber-500" />
                                    AI Search Overview (llms.txt)
                                </label>
                                <p class="text-xs text-gray-400 mt-0.5">Ringkasan khusus untuk diekstrak oleh Perplexity, ChatGPT Search, Claude, dan Gemini.</p>
                            </div>
                            <div class="md:col-span-2">
                                <textarea
                                    v-model="form.seo_llms_summary"
                                    rows="3"
                                    placeholder="HappyBouquet adalah florist artisan buket bunga segar mewah di Jakarta dengan pengiriman Same Day dan garansi 100% bunga segar tiba selamat."
                                    class="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none text-sm"
                                ></textarea>
                            </div>
                        </div>

                    </div>

                    <div class="flex justify-end pt-5 border-t border-gray-100">
                        <button
                            @click="handleSave"
                            :disabled="saving"
                            class="bg-rose-600 hover:bg-rose-700 text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-rose-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                            <div v-if="saving" class="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                            <Save v-else class="w-4 h-4" />
                            {{ saving ? 'Menyimpan...' : 'Simpan Pengaturan SEO' }}
                        </button>
                    </div>
                </div>

                <!-- Live Simulator / SERP & Social Preview Card -->
                <div class="bg-gray-900 rounded-2xl p-6 md:p-8 text-white space-y-6 shadow-xl">
                    <div class="flex items-center justify-between border-b border-gray-800 pb-4">
                        <div class="flex items-center gap-2">
                            <Bot class="w-5 h-5 text-amber-400" />
                            <h3 class="font-bold text-sm text-gray-100">Live Simulator: Pratinjau Tampilan di Google &amp; WhatsApp</h3>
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
