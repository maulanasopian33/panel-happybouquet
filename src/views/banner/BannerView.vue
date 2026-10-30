<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useBanner } from '@/composables/useBanner';
import { getMediaUrl } from '@/lib/mediaUrl';
import type { HeroBanner } from '@/types/banner';
import MediaPicker from '@/components/media/MediaPicker.vue';
import { 
    Image as ImageIcon, 
    Plus, 
    Edit2, 
    Trash2,
    ExternalLink
} from 'lucide-vue-next';

const { banners, loading, error, fetchBanners, addBanner, updateBanner, deleteBanner } = useBanner();

const showModal = ref(false);
const isEditing = ref(false);
const selectedBannerId = ref<number | null>(null);
const previewUrl = ref<string | null>(null);
const saving = ref(false);
const deletingId = ref<number | null>(null);
const showMediaPicker = ref(false);
const selectedMediaPath = ref<string | null>(null);

const form = ref({
    title: '',
    link: '',
    order: 0,
});

onMounted(() => {
    fetchBanners();
});

const openCreateModal = () => {
    isEditing.value = false;
    selectedBannerId.value = null;
    form.value = { title: '', link: '', order: banners.value.length + 1 };
    previewUrl.value = null;
    selectedMediaPath.value = null;
    showModal.value = true;
};

const openEditModal = (banner: HeroBanner) => {
    isEditing.value = true;
    selectedBannerId.value = banner.id;
    form.value = { 
        title: banner.title || '', 
        link: banner.link || '', 
        order: banner.order,
    };
    previewUrl.value = getMediaUrl(banner.imageUrl);
    selectedMediaPath.value = null;
    showModal.value = true;
};

const handleMediaSelect = (media: any) => {
    previewUrl.value = getMediaUrl(media.path);
    selectedMediaPath.value = media.path;
    showMediaPicker.value = false;
};

// Save actions are handled by saveAction below

// Re-writing handleSave properly
const saveAction = async () => {
    saving.value = true;
    try {
        if (!selectedMediaPath.value && !isEditing.value) {
            alert('Pilih gambar dari Media Library terlebih dahulu');
            saving.value = false;
            return;
        }

        const payload: any = {
            name: form.value.title || '',
            price: '0',
            link: form.value.link || '',
            order: form.value.order.toString(),
        };
        if (selectedMediaPath.value) {
            payload.imageUrl = getMediaUrl(selectedMediaPath.value);
        }

        if (isEditing.value && selectedBannerId.value) {
            await updateBanner(selectedBannerId.value, payload);
        } else {
            await addBanner(payload);
        }
        showModal.value = false;
    } catch (err: any) {
        alert(err.message || 'Failed to save banner');
    } finally {
        saving.value = false;
    }
}

const handleDelete = async (id: number) => {
    if (confirm('Are you sure you want to delete this banner?')) {
        deletingId.value = id;
        try {
            await deleteBanner(id);
        } catch (err: any) {
            alert(err.message || 'Failed to delete banner');
        } finally {
            deletingId.value = null;
        }
    }
};
</script>

<template>
    <div class="p-6 max-w-7xl mx-auto pb-20">
        <!-- Header -->
        <div class="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
            <div>
                <h1 class="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <ImageIcon class="w-6 h-6 text-rose-600" />
                    Hero Banners
                </h1>
                <p class="text-gray-500 mt-1">Manage sliding banners on the homepage.</p>
            </div>
            <button 
                @click="openCreateModal"
                :disabled="loading"
                class="bg-rose-600 hover:bg-rose-700 text-white px-5 py-2.5 rounded-xl font-bold shadow-lg shadow-rose-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
                <Plus class="w-5 h-5" />
                New Banner
            </button>
        </div>

        <!-- List -->
        <div v-if="loading" class="py-12 text-center text-gray-500">
            <div class="animate-spin w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full mx-auto mb-2"></div>
            Loading banners...
        </div>

        <div v-else-if="banners.length === 0" class="bg-white rounded-2xl border border-dashed border-gray-300 p-12 text-center">
            <div class="w-16 h-16 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <ImageIcon class="w-8 h-8 text-rose-300" />
            </div>
            <h3 class="text-lg font-bold text-gray-900 mb-1">No Banners Found</h3>
            <p class="text-gray-500 mb-6">Add eye-catching banners to your landing page!</p>
            <button 
                @click="openCreateModal"
                class="text-rose-600 font-bold hover:underline"
            >
                Create New Banner
            </button>
        </div>

        <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div 
                v-for="banner in banners" 
                :key="banner.id"
                class="group bg-white rounded-3xl border border-gray-100 shadow-sm hover:shadow-xl transition-all overflow-hidden"
            >
                <!-- Image Preview -->
                <div class="aspect-[21/9] bg-gray-100 relative overflow-hidden">
                    <img 
                        :src="getMediaUrl(banner.imageUrl)" 
                        class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    >
                    <div class="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-6">
                        <div class="text-white">
                            <span class="text-xs font-bold bg-rose-600 px-2 py-1 rounded-lg mb-2 inline-block">Order: {{ banner.order }}</span>
                            <h3 class="text-xl font-bold line-clamp-1">{{ banner.title || 'Untitled Banner' }}</h3>
                        </div>
                    </div>
                </div>
                
                <div class="p-6 flex items-center justify-between bg-white">
                    <div class="flex items-center gap-2 text-sm text-gray-500">
                        <ExternalLink class="w-4 h-4" />
                        <span class="line-clamp-1">{{ banner.link || 'No Link' }}</span>
                    </div>
                    <div class="flex gap-2">
                        <button 
                            @click="openEditModal(banner)"
                            class="p-2 bg-gray-50 hover:bg-rose-50 text-gray-600 hover:text-rose-600 rounded-xl transition-colors"
                        >
                            <Edit2 class="w-4 h-4" />
                        </button>
                        <button 
                            @click="handleDelete(banner.id)"
                            :disabled="deletingId === banner.id"
                            class="p-2 bg-gray-50 hover:bg-red-50 text-gray-400 hover:text-red-600 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                        >
                            <div v-if="deletingId === banner.id" class="animate-spin w-4 h-4 border-2 border-red-500 border-t-transparent rounded-full"></div>
                            <Trash2 v-else class="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </div>
        </div>

        <!-- Modal -->
        <Teleport to="body">
            <Transition name="modal">
                <div v-if="showModal" class="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <!-- Backdrop -->
                    <div class="absolute inset-0 bg-black/50 backdrop-blur-sm" @click="showModal = false" />
                    <!-- Content -->
                    <div class="relative bg-white rounded-3xl w-full max-w-xl p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
                        <h2 class="text-2xl font-bold text-gray-900 mb-6">
                            {{ isEditing ? 'Edit Banner' : 'New Hero Banner' }}
                        </h2>
                        
                        <div class="space-y-6">
                            <!-- Image Upload -->
                            <div>
                                <label class="block text-sm font-bold text-gray-700 mb-2">Banner Image</label>
                                <div 
                                    @click="showMediaPicker = true"
                                    class="aspect-[21/9] rounded-2xl border-2 border-dashed border-gray-200 hover:border-rose-300 bg-gray-50 flex flex-col items-center justify-center cursor-pointer overflow-hidden relative group"
                                >
                                    <img v-if="previewUrl" :src="previewUrl" class="w-full h-full object-cover">
                                    <div v-else class="flex flex-col items-center text-gray-400">
                                        <ImageIcon class="w-10 h-10 mb-2" />
                                        <span class="font-bold">Klik untuk pilih gambar</span>
                                        <span class="text-xs">dari Media Library</span>
                                    </div>
                                    <div v-if="previewUrl" class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                        <span class="text-white font-bold flex items-center gap-2"><ImageIcon class="w-5 h-5" /> Ganti Gambar</span>
                                    </div>
                                </div>
                            </div>

                            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label class="block text-sm font-bold text-gray-700 mb-1">Banner Title</label>
                                    <input 
                                        v-model="form.title"
                                        type="text"
                                        placeholder="Display title"
                                        class="w-full px-4 py-2 border rounded-xl focus:border-rose-500 outline-none"
                                    >
                                </div>
                                <div>
                                    <label class="block text-sm font-bold text-gray-700 mb-1">Display Order</label>
                                    <input 
                                        v-model.number="form.order"
                                        type="number"
                                        class="w-full px-4 py-2 border rounded-xl focus:border-rose-500 outline-none"
                                    >
                                </div>
                            </div>
                            
                            <div>
                                <label class="block text-sm font-bold text-gray-700 mb-1">Redirect Link (URL)</label>
                                <input 
                                    v-model="form.link"
                                    type="text"
                                    placeholder="/category/1 or https://..."
                                    class="w-full px-4 py-2 border rounded-xl focus:border-rose-500 outline-none"
                                >
                            </div>
                        </div>
                        
                        <div class="flex gap-4 mt-10">
                            <button 
                                @click="showModal = false"
                                class="flex-1 py-4 bg-gray-100 hover:bg-gray-200 text-gray-600 font-bold rounded-2xl transition-colors"
                            >
                                Cancel
                            </button>
                            <button 
                                @click="saveAction"
                                :disabled="saving"
                                class="flex-1 py-4 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-2xl shadow-lg shadow-rose-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                            >
                                <div v-if="saving" class="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                                {{ saving ? 'Saving...' : 'Save Banner' }}
                            </button>
                        </div>
                    </div>
                </div>
            </Transition>
        </Teleport>
    </div>

    <MediaPicker
        :show="showMediaPicker"
        @select="handleMediaSelect"
        @close="showMediaPicker = false"
    />
</template>

<style scoped>
.modal-enter-active,
.modal-leave-active {
    transition: opacity 0.2s ease;
}
.modal-enter-from,
.modal-leave-to {
    opacity: 0;
}
</style>
