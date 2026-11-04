<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useProduct } from '@/composables/useProduct';
import { useCategory } from '@/composables/useCategory';
import { useInventory } from '@/composables/useInventory';
import { useOrderChannel } from '@/composables/useOrderChannel';
import { useToast } from '@/composables/useToast';
import { getMediaUrl } from '@/lib/mediaUrl';
import type { Product, ProductInput, RecipeItem } from '@/types/product';
import type { Material } from '@/types/inventory';
import type { Category } from '@/types/category';
import type { OrderChannel } from '@/types/orderChannel';
import ConfirmModal from '@/components/common/ConfirmModal.vue';
import MediaPicker from '@/components/media/MediaPicker.vue';

const router = useRouter();
const route = useRoute();
const { fetchProductById, updateProduct, deleteProduct, getCostTemplates, calculateBaseCost, calculateHPP } = useProduct();
const { categories, fetchCategories } = useCategory();
const { materials, fetchMaterials } = useInventory();
const { channels, fetchChannels } = useOrderChannel();
const toast = useToast();

const product = ref<Product | null>(null);
const loading = ref(true);
const saving = ref(false);
const activeTab = ref<'overview' | 'recipe' | 'settings'>('overview');

// Delete modal
const showDeleteModal = ref(false);
const deleting = ref(false);

// Form state (for editing)
const form = reactive<ProductInput>({
  name: '',
  description: '',
  sellingPrice: 0,
  categoryId: undefined,
  status: 'active',
  type: 'ready',
  preorder_duration: undefined,
  recipe: [],
  laborCost: 0,
  channelEntries: [],
  photo_url: undefined,
});

const photoPreview = ref<string | null>(null);
const showMediaPicker = ref(false);

// Computed
const baseCost = computed(() => calculateBaseCost(form.recipe || [], materials.value));
const totalHPP = computed(() => calculateHPP(baseCost.value, form.laborCost || 0));
const profitMargin = computed(() => {
  if (form.sellingPrice <= 0) return 0;
  return ((form.sellingPrice - totalHPP.value) / form.sellingPrice) * 100;
});
const netProfit = computed(() => form.sellingPrice - totalHPP.value);

const parsedVariants = computed(() => {
  if (!product.value?.variants) return null;
  if (typeof product.value.variants === 'string') {
    try {
      return JSON.parse(product.value.variants);
    } catch {
      return null;
    }
  }
  return product.value.variants;
});

const parsedGallery = computed(() => {
  if (!product.value?.gallery_urls) return [];
  if (typeof product.value.gallery_urls === 'string') {
    try {
      return JSON.parse(product.value.gallery_urls);
    } catch {
      return [];
    }
  }
  return Array.isArray(product.value.gallery_urls) ? product.value.gallery_urls : [];
});

const formatPrice = (price: number | undefined) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price || 0);
};

const formatDate = (date: string) => {
  return new Date(date).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

// Methods
const loadProduct = async () => {
  loading.value = true;
  try {
    const id = route.params.id as string;
    const data = await fetchProductById(id);
    if (data) {
      product.value = data;
      // Sync to form
      form.name = data.name;
      form.description = data.description || '';
      form.sellingPrice = Number(data.price) || 0;
      form.categoryId = data.category_id || data.categoryId;
      form.status = data.is_active ? 'active' : 'inactive';
      form.type = data.type || 'ready';
      form.preorder_duration = data.preorder_duration;
      photoPreview.value = data.photo_url || null;

      // Load cost templates
      try {
        const templates = await getCostTemplates(Number(data.id));
        if (templates && templates.length > 0) {
          // Reconstruct recipe and labor cost from templates
          const materialTemplates = templates.filter((t: any) => t.cost_type === 'material');
          const laborTemplate = templates.find((t: any) => t.cost_type === 'labor');

          if (laborTemplate) {
            form.laborCost = laborTemplate.amount;
          }
        }
      } catch (e) {
        // Ignore error loading templates
      }
    }
  } catch (e: any) {
    toast.error('Gagal memuat produk');
  } finally {
    loading.value = false;
  }
};

const handleMediaSelect = (media: any) => {
  photoPreview.value = getMediaUrl(media.path);
  form.photo_url = media.path;
  showMediaPicker.value = false;
};

const removePhoto = () => {
  form.photo_url = undefined;
  photoPreview.value = null;
};

const addRecipeItem = () => {
  if (!form.recipe) form.recipe = [];
  form.recipe.push({ materialId: '', quantity: 1 });
};

const removeRecipeItem = (index: number) => {
  if (form.recipe) form.recipe.splice(index, 1);
};

const handleSave = async () => {
  if (!form.name || form.name.trim().length < 3) {
    toast.error('Nama produk minimal 3 karakter');
    return;
  }
  if (!form.sellingPrice || form.sellingPrice <= 0) {
    toast.error('Harga jual harus lebih dari 0');
    return;
  }

  saving.value = true;
  try {
    await updateProduct(route.params.id as string, form);
    toast.success('Perubahan berhasil disimpan');
    await loadProduct();
  } catch (e: any) {
    toast.error(e.message || 'Gagal menyimpan perubahan');
  } finally {
    saving.value = false;
  }
};

const confirmDelete = () => {
  showDeleteModal.value = true;
};

const handleDelete = async () => {
  deleting.value = true;
  try {
    await deleteProduct(route.params.id as string);
    toast.success('Produk berhasil dihapus');
    router.push('/products');
  } catch (e: any) {
    toast.error(e.message || 'Gagal menghapus produk');
  } finally {
    deleting.value = false;
    showDeleteModal.value = false;
  }
};

onMounted(async () => {
  await Promise.all([loadProduct(), fetchCategories(), fetchMaterials(), fetchChannels()]);
});
</script>

<template>
  <div class="min-h-screen bg-gray-50">
    <!-- Header -->
    <div class="bg-white border-b border-gray-200 sticky top-0 z-20">
      <div class="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-3 sm:py-4">
        <div class="flex items-center justify-between gap-3">
          <div class="flex items-center gap-2 sm:gap-4 min-w-0">
            <button
              @click="router.push('/products')"
              class="p-1.5 sm:p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors shrink-0"
            >
              <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </button>
            <div v-if="!loading && product" class="min-w-0">
              <h1 class="text-base sm:text-2xl font-bold text-gray-900 truncate">{{ product.name }}</h1>
              <p class="text-xs sm:text-sm text-gray-500 hidden sm:block">Detail produk</p>
            </div>
            <div v-else class="h-6 sm:h-8 w-32 sm:w-48 bg-gray-200 rounded animate-pulse" />
          </div>
          <div v-if="!loading && product" class="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <button
              @click="confirmDelete"
              class="px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-red-600 bg-red-50 rounded-xl hover:bg-red-100 transition-colors"
            >
              Hapus
            </button>
            <button
              @click="handleSave"
              :disabled="saving"
              class="px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-white bg-rose-600 rounded-xl hover:bg-rose-700 disabled:opacity-50 transition-colors"
            >
              {{ saving ? 'Menyimpan...' : 'Simpan' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-6">
      <!-- Loading -->
      <div v-if="loading" class="space-y-6">
        <div class="h-12 bg-gray-200 rounded-xl w-64 animate-pulse" />
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div class="lg:col-span-2 space-y-6">
            <div class="h-64 bg-gray-200 rounded-2xl animate-pulse" />
          </div>
          <div class="space-y-6">
            <div class="h-48 bg-gray-200 rounded-2xl animate-pulse" />
          </div>
        </div>
      </div>

      <!-- Content -->
      <div v-else-if="product">
        <!-- Tabs -->
        <div class="flex gap-0.5 sm:gap-1 p-0.5 sm:p-1 bg-gray-100 rounded-lg sm:rounded-xl w-full sm:w-fit mb-4 sm:mb-6 overflow-x-auto">
          <button
            @click="activeTab = 'overview'"
            :class="[
              'flex-1 sm:flex-none px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-md sm:rounded-lg transition-colors whitespace-nowrap',
              activeTab === 'overview' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            ]"
          >
            Ringkasan
          </button>
          <button
            @click="activeTab = 'recipe'"
            :class="[
              'flex-1 sm:flex-none px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-md sm:rounded-lg transition-colors whitespace-nowrap',
              activeTab === 'recipe' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            ]"
          >
            Resep
          </button>
          <button
            @click="activeTab = 'settings'"
            :class="[
              'flex-1 sm:flex-none px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-md sm:rounded-lg transition-colors whitespace-nowrap',
              activeTab === 'settings' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            ]"
          >
            Pengaturan
          </button>
        </div>

        <!-- Tab: Overview -->
        <div v-show="activeTab === 'overview'" class="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          <div class="lg:col-span-2 space-y-4 sm:space-y-6">
            <!-- Product Image -->
            <div class="bg-white rounded-xl sm:rounded-2xl border border-gray-200 overflow-hidden">
              <div class="aspect-video bg-gray-100">
                <img
                  v-if="product.photo_url"
                  :src="getMediaUrl(product.photo_url)"
                  :alt="product.name"
                  class="w-full h-full object-cover"
                />
                <div v-else class="w-full h-full flex items-center justify-center">
                  <svg class="w-12 h-12 sm:w-16 sm:h-16 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
              </div>
              <div class="p-4 sm:p-6">
                <h2 class="text-base sm:text-xl font-semibold text-gray-900 mb-1.5 sm:mb-2">{{ product.name }}</h2>
                <p v-if="product.description" class="text-xs sm:text-base text-gray-600 mb-3 sm:mb-4">{{ product.description }}</p>
                <div class="flex flex-wrap gap-1.5 sm:gap-2">
                  <span
                    :class="[
                      'px-2 sm:px-3 py-0.5 sm:py-1 text-[11px] sm:text-sm font-medium rounded-full',
                      product.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                    ]"
                  >
                    {{ product.is_active ? 'Aktif' : 'Draft' }}
                  </span>
                  <span
                    :class="[
                      'px-2 sm:px-3 py-0.5 sm:py-1 text-[11px] sm:text-sm font-medium rounded-full',
                      product.type === 'preorder' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'
                    ]"
                  >
                    {{ product.type === 'preorder' ? 'Pre-order' : 'Ready Stock' }}
                  </span>
                  <span v-if="product.category" class="px-2 sm:px-3 py-0.5 sm:py-1 text-[11px] sm:text-sm font-medium rounded-full bg-gray-100 text-gray-700">
                    {{ product.category.name }}
                  </span>
                  <span class="px-2 sm:px-3 py-0.5 sm:py-1 text-[11px] sm:text-sm font-medium rounded-full bg-emerald-100 text-emerald-800">
                    Stok: {{ product.stock ?? 20 }} unit
                  </span>
                </div>

                <!-- Multi-image Gallery Preview -->
                <div v-if="parsedGallery.length > 0" class="mt-4 pt-4 border-t border-gray-100">
                  <p class="text-xs font-semibold text-gray-700 mb-2">Galeri Foto Tambahan ({{ parsedGallery.length }} Foto)</p>
                  <div class="grid grid-cols-4 sm:grid-cols-6 gap-2">
                    <div
                      v-for="(gImg, gIdx) in parsedGallery"
                      :key="gIdx"
                      class="aspect-square rounded-lg border border-gray-200 overflow-hidden bg-gray-50"
                    >
                      <img :src="getMediaUrl(gImg)" class="w-full h-full object-cover" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Stats Cards -->
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4">
              <div class="bg-white rounded-xl border border-gray-200 p-3 sm:p-4">
                <p class="text-[11px] sm:text-sm text-gray-500 mb-0.5 sm:mb-1">HPP</p>
                <p class="text-sm sm:text-lg font-bold text-gray-900">{{ formatPrice(totalHPP) }}</p>
              </div>
              <div class="bg-white rounded-xl border border-gray-200 p-3 sm:p-4">
                <p class="text-[11px] sm:text-sm text-gray-500 mb-0.5 sm:mb-1">Harga Jual</p>
                <p class="text-sm sm:text-lg font-bold text-rose-600">{{ formatPrice(product.price ?? 0) }}</p>
              </div>
              <div class="bg-white rounded-xl border border-gray-200 p-3 sm:p-4">
                <p class="text-[11px] sm:text-sm text-gray-500 mb-0.5 sm:mb-1">Profit</p>
                <p
                  :class="[
                    'text-sm sm:text-lg font-bold',
                    netProfit >= 0 ? 'text-green-600' : 'text-red-600'
                  ]"
                >
                  {{ formatPrice(netProfit) }}
                </p>
              </div>
              <div class="bg-white rounded-xl border border-gray-200 p-3 sm:p-4">
                <p class="text-[11px] sm:text-sm text-gray-500 mb-0.5 sm:mb-1">Margin</p>
                <p
                  :class="[
                    'text-sm sm:text-lg font-bold',
                    profitMargin >= 0 ? 'text-green-600' : 'text-red-600'
                  ]"
                >
                  {{ profitMargin.toFixed(1) }}%
                </p>
              </div>
            </div>

            <!-- Variants Preview Card -->
            <div v-if="parsedVariants" class="bg-white rounded-xl sm:rounded-2xl border border-gray-200 p-4 sm:p-6 space-y-4">
              <h3 class="text-sm sm:text-base font-semibold text-gray-900">Varian Tersedia</h3>
              <div v-if="parsedVariants.sizes && parsedVariants.sizes.length > 0">
                <p class="text-xs text-gray-500 mb-1.5 font-medium">Ukuran & Tangkai:</p>
                <div class="flex flex-wrap gap-2">
                  <span
                    v-for="(s, idx) in parsedVariants.sizes"
                    :key="idx"
                    class="px-2.5 py-1 text-xs bg-gray-50 border border-gray-200 rounded-lg text-gray-700"
                  >
                    {{ s.name }} ({{ s.stems }}) - <strong class="text-rose-600">+{{ formatPrice(s.priceModifier) }}</strong>
                  </span>
                </div>
              </div>
              <div v-if="parsedVariants.wrappings && parsedVariants.wrappings.length > 0" class="pt-2 border-t border-gray-100">
                <p class="text-xs text-gray-500 mb-1.5 font-medium">Kertas Wrapping:</p>
                <div class="flex flex-wrap gap-2">
                  <span
                    v-for="(w, idx) in parsedVariants.wrappings"
                    :key="idx"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs bg-gray-50 border border-gray-200 rounded-lg text-gray-700"
                  >
                    <span class="w-3 h-3 rounded-full border border-gray-300" :style="{ backgroundColor: w.color }"></span>
                    {{ w.name }}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <!-- Sidebar -->
          <div class="space-y-4 sm:space-y-6">
            <!-- Quick Info -->
            <div class="bg-white rounded-xl sm:rounded-2xl border border-gray-200 p-4 sm:p-6">
              <h3 class="text-xs sm:text-sm font-medium text-gray-500 mb-3 sm:mb-4">Informasi</h3>
              <div class="space-y-2.5 sm:space-y-3">
                <div class="flex justify-between">
                  <span class="text-xs sm:text-sm text-gray-600">Dibuat</span>
                  <span class="text-xs sm:text-sm text-gray-900">{{ formatDate(product.createdAt) }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-xs sm:text-sm text-gray-600">Diupdate</span>
                  <span class="text-xs sm:text-sm text-gray-900">{{ formatDate(product.updatedAt) }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-xs sm:text-sm text-gray-600">Tipe</span>
                  <span class="text-xs sm:text-sm text-gray-900">{{ product.type === 'preorder' ? 'Pre-order' : 'Ready Stock' }}</span>
                </div>
                <div v-if="product.preorder_duration" class="flex justify-between">
                  <span class="text-xs sm:text-sm text-gray-600">Durasi PO</span>
                  <span class="text-xs sm:text-sm text-gray-900">{{ product.preorder_duration }} hari</span>
                </div>
                <!-- GBP Status -->
                <div v-if="product.gbp_posted" class="flex justify-between">
                  <span class="text-xs sm:text-sm text-gray-600">GBP Status</span>
                  <span class="text-xs sm:text-sm text-green-600 font-medium flex items-center gap-1">
                    <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.177-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                    </svg>
                    Diposting
                  </span>
                </div>
                <div v-if="product.gbp_location" class="flex justify-between">
                  <span class="text-xs sm:text-sm text-gray-600">Lokasi GBP</span>
                  <span class="text-xs sm:text-sm text-gray-900">{{ product.gbp_location }}</span>
                </div>
                <div v-if="product.gbp_posted_at" class="flex justify-between">
                  <span class="text-xs sm:text-sm text-gray-600">Diposting pada</span>
                  <span class="text-xs sm:text-sm text-gray-900">{{ formatDate(product.gbp_posted_at) }}</span>
                </div>
              </div>
            </div>

            <!-- Profit Simulator -->
            <div class="bg-gradient-to-br from-rose-50 to-pink-50 rounded-xl sm:rounded-2xl border border-rose-100 p-4 sm:p-6">
              <h3 class="text-xs sm:text-sm font-medium text-gray-700 mb-3 sm:mb-4">Simulator Profit</h3>
              <div class="space-y-2.5 sm:space-y-3">
                <div>
                  <label class="text-[11px] sm:text-xs text-gray-500">Biaya Bahan</label>
                  <p class="text-xs sm:text-sm font-medium text-gray-900">{{ formatPrice(baseCost) }}</p>
                </div>
                <div>
                  <label class="text-[11px] sm:text-xs text-gray-500">Biaya Jasa</label>
                  <p class="text-xs sm:text-sm font-medium text-gray-900">{{ formatPrice(form.laborCost || 0) }}</p>
                </div>
                <div class="border-t border-rose-200 pt-2.5 sm:pt-3">
                  <label class="text-[11px] sm:text-xs text-gray-500">Total HPP</label>
                  <p class="text-sm sm:text-lg font-bold text-gray-900">{{ formatPrice(totalHPP) }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Tab: Recipe -->
        <div v-show="activeTab === 'recipe'" class="bg-white rounded-xl sm:rounded-2xl border border-gray-200 p-4 sm:p-6">
          <div class="flex items-center justify-between mb-4 sm:mb-6">
            <h2 class="text-base sm:text-lg font-semibold text-gray-900">Resep / Bahan</h2>
            <button
              @click="addRecipeItem"
              class="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-medium text-rose-600 bg-rose-50 rounded-lg hover:bg-rose-100 transition-colors"
            >
              <svg class="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
              </svg>
              <span class="hidden sm:inline">Tambah Bahan</span>
              <span class="sm:hidden">Tambah</span>
            </button>
          </div>

          <div v-if="!form.recipe || form.recipe.length === 0" class="text-center py-8">
            <svg class="w-12 h-12 text-gray-300 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
            <p class="text-gray-500">Belum ada bahan</p>
            <p class="text-sm text-gray-400">Klik "Tambah Bahan" untuk menambahkan bahan ke resep</p>
          </div>

          <div v-else class="space-y-2 sm:space-y-3">
            <div
              v-for="(item, index) in (form.recipe || [])"
              :key="index"
              class="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 p-2.5 sm:p-3 bg-gray-50 rounded-xl"
            >
              <div class="flex items-center gap-2 sm:flex-1">
                <span class="text-xs sm:text-sm font-medium text-gray-400 w-5 sm:w-6">{{ index + 1 }}.</span>
                <select
                  v-model="item.materialId"
                  class="flex-1 min-w-0 px-2.5 sm:px-3 py-2 text-xs sm:text-sm border border-gray-200 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                >
                  <option value="">Pilih Bahan</option>
                  <option v-for="mat in materials" :key="mat.id" :value="mat.id">
                    {{ mat.name }} ({{ formatPrice(mat.pricePerUnit) }}/{{ mat.unit }})
                  </option>
                </select>
              </div>
              <div class="flex items-center gap-2 sm:gap-3">
                <input
                  v-model.number="item.quantity"
                  type="number"
                  min="0.1"
                  step="0.1"
                  class="w-20 sm:w-24 px-2.5 sm:px-3 py-2 text-xs sm:text-sm border border-gray-200 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                  placeholder="Qty"
                />
                <button
                  @click="removeRecipeItem(index)"
                  class="p-1.5 sm:p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <svg class="w-4 h-4 sm:w-5 sm:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          <!-- Base Cost Summary -->
          <div v-if="form.recipe && form.recipe.length > 0" class="mt-4 sm:mt-6 p-3 sm:p-4 bg-gray-50 rounded-xl">
            <div class="flex items-center justify-between">
              <span class="text-xs sm:text-sm text-gray-600">Total Biaya Bahan:</span>
              <span class="text-base sm:text-lg font-semibold text-gray-900">{{ formatPrice(baseCost) }}</span>
            </div>
          </div>
        </div>

        <!-- Tab: Settings -->
        <div v-show="activeTab === 'settings'" class="space-y-4 sm:space-y-6">
          <div class="bg-white rounded-xl sm:rounded-2xl border border-gray-200 p-4 sm:p-6">
            <h2 class="text-base sm:text-lg font-semibold text-gray-900 mb-4 sm:mb-6">Pengaturan Produk</h2>

            <div class="space-y-4 sm:space-y-5">
              <!-- Name -->
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1.5">Nama Produk</label>
                <input
                  v-model="form.name"
                  type="text"
                  class="w-full px-4 py-2.5 text-sm border border-gray-200 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <!-- Category -->
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1.5">Kategori</label>
                <select
                  v-model="form.categoryId"
                  class="w-full px-4 py-2.5 text-sm border border-gray-200 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                >
                  <option :value="null">Pilih Kategori</option>
                  <option v-for="cat in categories" :key="cat.id" :value="cat.id">
                    {{ cat.name }}
                  </option>
                </select>
              </div>

              <!-- Status & Type -->
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1.5">Status</label>
                  <select
                    v-model="form.status"
                    class="w-full px-4 py-2.5 text-sm border border-gray-200 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                  >
                    <option value="active">Aktif</option>
                    <option value="inactive">Draft</option>
                  </select>
                </div>
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1.5">Tipe</label>
                  <select
                    v-model="form.type"
                    class="w-full px-4 py-2.5 text-sm border border-gray-200 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                  >
                    <option value="ready">Ready Stock</option>
                    <option value="preorder">Pre-order</option>
                  </select>
                </div>
              </div>

              <!-- Preorder Duration -->
              <div v-if="form.type === 'preorder'">
                <label class="block text-sm font-medium text-gray-700 mb-1.5">Durasi Pre-order (hari)</label>
                <input
                  v-model.number="form.preorder_duration"
                  type="number"
                  min="1"
                  class="w-full px-4 py-2.5 text-sm border border-gray-200 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <!-- Description -->
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1.5">Deskripsi</label>
                <textarea
                  v-model="form.description"
                  rows="3"
                  class="w-full px-4 py-2.5 text-sm border border-gray-200 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 resize-none"
                />
              </div>

              <!-- Photo -->
              <div>
                <label class="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5">Foto Produk</label>
                <div class="flex flex-col sm:flex-row items-start gap-3 sm:gap-4">
                  <div
                    :class="[
                      'w-24 h-24 sm:w-32 sm:h-32 rounded-xl border-2 border-dashed flex items-center justify-center overflow-hidden shrink-0',
                      photoPreview ? 'border-gray-200' : 'border-gray-300 bg-gray-50'
                    ]"
                  >
                    <img v-if="photoPreview" :src="photoPreview" class="w-full h-full object-cover" />
                    <svg v-else class="w-6 h-6 sm:w-8 sm:h-8 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div class="flex-1 w-full sm:w-auto">
                    <button
                      type="button"
                      @click="showMediaPicker = true"
                      class="inline-flex items-center gap-2 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white bg-rose-600 rounded-lg hover:bg-rose-700 transition-colors"
                    >
                      <svg class="w-4 h-4 sm:w-5 sm:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      Pilih dari Library
                    </button>
                    <button
                      v-if="photoPreview"
                      @click="removePhoto"
                      class="ml-2 text-xs sm:text-sm text-red-600 hover:text-red-700"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              </div>

              <!-- Pricing -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1.5">Biaya Jasa</label>
                  <input
                    v-model.number="form.laborCost"
                    type="number"
                    min="0"
                    class="w-full px-4 py-2.5 text-sm border border-gray-200 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1.5">Harga Jual</label>
                  <input
                    v-model.number="form.sellingPrice"
                    type="number"
                    min="0"
                    class="w-full px-4 py-2.5 text-sm border border-gray-200 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              </div>
            </div>
          </div>

          <!-- Order Channels -->
          <div class="bg-white rounded-xl sm:rounded-2xl border border-gray-200 p-4 sm:p-6">
            <h2 class="text-base sm:text-lg font-semibold text-gray-900 mb-3 sm:mb-4">Saluran Pesanan</h2>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
              <label
                v-for="channel in channels"
                :key="channel.id"
                :class="[
                  'flex items-center gap-3 p-3 border rounded-xl cursor-pointer transition-colors',
                  form.channelEntries?.some(e => e.channel_id === channel.id)
                    ? 'border-rose-500 bg-rose-50'
                    : 'border-gray-200 hover:border-gray-300'
                ]"
              >
                <input
                  type="checkbox"
                  :checked="form.channelEntries?.some(e => e.channel_id === channel.id)"
                  @change="(e) => {
                    if (!form.channelEntries) form.channelEntries = [];
                    if ((e.target as HTMLInputElement).checked) {
                      form.channelEntries.push({ channel_id: channel.id, store_url: '' });
                    } else {
                      form.channelEntries = form.channelEntries.filter(e => e.channel_id !== channel.id);
                    }
                  }"
                  class="w-4 h-4 rounded border-gray-300 text-rose-600 focus:ring-rose-500"
                />
                <span class="text-sm font-medium text-gray-700">{{ channel.name }}</span>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Delete Modal -->
    <ConfirmModal
      :show="showDeleteModal"
      title="Hapus Produk"
      message="Apakah Anda yakin ingin menghapus produk ini? Tindakan ini tidak dapat dibatalkan."
      confirm-text="Hapus"
      variant="danger"
      @confirm="handleDelete"
      @cancel="showDeleteModal = false"
    />

    <MediaPicker
      :show="showMediaPicker"
      @select="handleMediaSelect"
      @close="showMediaPicker = false"
    />
  </div>
</template>
