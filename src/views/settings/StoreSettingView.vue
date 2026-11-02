<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useSetting, type StoreSettings } from '@/composables/useSetting';
import { Settings, Save, Store } from 'lucide-vue-next';

const { settings, loading, saving, error, fetchSettings, saveSettings } = useSetting();

const form = ref<Partial<StoreSettings>>({});
const saved = ref(false);

onMounted(async () => {
    await fetchSettings();
    form.value = { ...settings.value };
});

// Field opsional: kosong = tombol marketplace tidak tampil di storefront
const fields: { key: keyof StoreSettings; label: string; placeholder: string; textarea?: boolean; hint?: string }[] = [
    { key: 'brand_name', label: 'Nama Toko', placeholder: 'HappyBouquet' },
    { key: 'whatsapp_number', label: 'Nomor WhatsApp', placeholder: '6281234567890', hint: 'Format internasional tanpa +, contoh: 6281234567890' },
    { key: 'email', label: 'Email', placeholder: 'hello@happybouquet.id' },
    { key: 'address', label: 'Alamat', placeholder: 'Jl. ...', textarea: true },
    { key: 'hours', label: 'Jam Buka', placeholder: 'Buka Setiap Hari: 08:00 - 21:00 WIB' },
    { key: 'instagram_url', label: 'Instagram', placeholder: 'https://instagram.com/...' },
    { key: 'tiktok_url', label: 'TikTok', placeholder: 'https://tiktok.com/@...' },
    { key: 'shopee_url', label: 'Link Toko Shopee', placeholder: 'https://shopee.co.id/...' },
    { key: 'tiktok_shop_url', label: 'Link TikTok Shop', placeholder: 'https://shop.tiktok.com/...' },
];

const handleSave = async () => {
    saved.value = false;
    try {
        await saveSettings(form.value);
        saved.value = true;
    } catch {
        // error sudah terisi di state `error`
    }
};
</script>

<template>
    <div class="p-6 max-w-4xl mx-auto pb-20">
        <!-- Header -->
        <div class="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
            <div>
                <h1 class="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <Store class="w-6 h-6 text-rose-600" />
                    Pengaturan Toko
                </h1>
                <p class="text-gray-500 mt-1">Data toko untuk seluruh halaman storefront (footer, kontak, PDP, checkout).</p>
            </div>
        </div>

        <!-- Loading -->
        <div v-if="loading" class="py-12 text-center text-gray-500">
            <div class="animate-spin w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full mx-auto mb-2"></div>
            Loading pengaturan...
        </div>

        <!-- Form -->
        <div v-else class="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-8 space-y-5">
            <div v-if="error" class="p-4 rounded-xl bg-red-50 text-red-600 text-sm font-bold">
                {{ error }}
            </div>
            <div v-if="saved" class="p-4 rounded-xl bg-green-50 text-green-700 text-sm font-bold flex items-center gap-2">
                <Save class="w-4 h-4" /> Tersimpan — perubahan langsung tampil di storefront.
            </div>

            <div v-for="f in fields" :key="f.key" class="grid grid-cols-1 md:grid-cols-3 gap-2 items-start">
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
                        class="w-full px-4 py-2 border border-gray-200 rounded-xl focus:border-rose-500 outline-none text-sm"
                    ></textarea>
                    <input
                        v-else
                        v-model="form[f.key]"
                        type="text"
                        :placeholder="f.placeholder"
                        class="w-full px-4 py-2 border border-gray-200 rounded-xl focus:border-rose-500 outline-none text-sm"
                    >
                </div>
            </div>

            <div class="flex justify-end pt-4 border-t border-gray-100">
                <button
                    @click="handleSave"
                    :disabled="saving"
                    class="bg-rose-600 hover:bg-rose-700 text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-rose-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <div v-if="saving" class="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                    <Save v-else class="w-4 h-4" />
                    {{ saving ? 'Menyimpan...' : 'Simpan Pengaturan' }}
                </button>
            </div>
        </div>
    </div>
</template>
