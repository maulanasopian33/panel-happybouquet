<script setup lang="ts">
import ReviewQueue from '@/components/ReviewQueue.vue'
import SeoEditor from '@/components/SeoEditor.vue'
import { ref, reactive, computed, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useProduct } from '@/composables/useProduct';
import { useCategory } from '@/composables/useCategory';
import { useInventory } from '@/composables/useInventory';
import { useOrderChannel } from '@/composables/useOrderChannel';
import { useToast } from '@/composables/useToast';
import { getMediaUrl } from '@/lib/mediaUrl';
import type { Product, ProductInput } from '@/types/product';
import ConfirmModal from '@/components/common/ConfirmModal.vue';
import MediaPicker from '@/components/media/MediaPicker.vue';

interface VariantSize {
  id: string;
  name: string;
  stems: string;
  priceModifier: number;
  diameter: string;
}

interface VariantWrapping {
  name: string;
  color: string;
}

interface KeyValueItem {
  label: string;
  value: string;
}

const router = useRouter();
const route = useRoute();
const { fetchProductBySlug, updateProduct, deleteProduct, parseCostTemplates, calculateBaseCost, calculateHPP } = useProduct();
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
const mediaPickerMode = ref<'main' | 'gallery'>('main');

// Customization state
const galleryUrls = ref<string[]>([]);
const variantSizes = ref<VariantSize[]>([]);
const variantWrappings = ref<VariantWrapping[]>([]);
const stockCount = ref<number>(20);
const ratingValue = ref<number>(4.9);
const reviewCount = ref<number>(128);
const compositionList = ref<KeyValueItem[]>([]);
const dimensionsList = ref<KeyValueItem[]>([]);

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

const parsedSpecs = computed(() => {
  if (!product.value?.specifications) return null;
  if (typeof product.value.specifications === 'string') {
    try {
      return JSON.parse(product.value.specifications);
    } catch {
      return null;
    }
  }
  return product.value.specifications;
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
    const slug = route.params.slug as string;
    const data = await fetchProductBySlug(slug);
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
      form.photo_url = data.photo_url || null;
      photoPreview.value = data.photo_url || null;
      form.channelEntries = (data.orderChannels || []).map((oc: any) => ({
        channel_id: oc.id,
        store_url: oc.ProductOrderChannel?.store_url || '',
      }));

      // Populate customizations
      if (data.gallery_urls && Array.isArray(data.gallery_urls)) {
        galleryUrls.value = [...data.gallery_urls];
      } else if (typeof data.gallery_urls === 'string') {
        try {
          galleryUrls.value = JSON.parse(data.gallery_urls);
        } catch {
          galleryUrls.value = [];
        }
      } else {
        galleryUrls.value = [];
      }

      if (data.variants) {
        const v = typeof data.variants === 'string' ? JSON.parse(data.variants) : data.variants;
        if (Array.isArray(v?.sizes)) variantSizes.value = v.sizes;
        if (Array.isArray(v?.wrappings)) variantWrappings.value = v.wrappings;
      }

      if (data.specifications) {
        const s = typeof data.specifications === 'string' ? JSON.parse(data.specifications) : data.specifications;
        if (Array.isArray(s?.composition)) compositionList.value = s.composition;
        if (Array.isArray(s?.dimensions)) dimensionsList.value = s.dimensions;
      }

      if (data.stock !== undefined && data.stock !== null) {
        stockCount.value = Number(data.stock);
      }
      if (data.rating !== undefined && data.rating !== null) {
        ratingValue.value = Number(data.rating);
      }
      if (data.review_count !== undefined && data.review_count !== null) {
        reviewCount.value = Number(data.review_count);
      }

      // Load cost templates ke bentuk resep + biaya jasa
      const parsedCosts = parseCostTemplates(data.costTemplates, materials.value);
      form.recipe = parsedCosts.recipe;
      form.laborCost = parsedCosts.laborCost;
    }
  } catch (e: any) {
    toast.error('Gagal memuat produk');
  } finally {
    loading.value = false;
  }
};

const openMediaPicker = (mode: 'main' | 'gallery') => {
  mediaPickerMode.value = mode;
  showMediaPicker.value = true;
};

const handleMediaSelect = (media: any) => {
  if (mediaPickerMode.value === 'main') {
    photoPreview.value = getMediaUrl(media.path);
    form.photo_url = media.path;
  } else {
    if (!galleryUrls.value.includes(media.path)) {
      galleryUrls.value.push(media.path);
    }
  }
  showMediaPicker.value = false;
};

const removePhoto = () => {
  form.photo_url = null;
  photoPreview.value = null;
};

const removeGalleryItem = (index: number) => {
  galleryUrls.value.splice(index, 1);
};

const addVariantSize = () => {
  variantSizes.value.push({
    id: `size-${Date.now()}`,
    name: 'Varian Baru',
    stems: '10 Tangkai',
    priceModifier: 0,
    diameter: 'Diameter ~30cm',
  });
};

const removeVariantSize = (index: number) => {
  variantSizes.value.splice(index, 1);
};

const addVariantWrapping = () => {
  variantWrappings.value.push({
    name: 'Warna Baru',
    color: '#d4af37',
  });
};

const removeVariantWrapping = (index: number) => {
  variantWrappings.value.splice(index, 1);
};

const addCompositionItem = () => {
  compositionList.value.push({ label: '', value: '' });
};

const removeCompositionItem = (index: number) => {
  compositionList.value.splice(index, 1);
};

const addDimensionItem = () => {
  dimensionsList.value.push({ label: '', value: '' });
};

const removeDimensionItem = (index: number) => {
  dimensionsList.value.splice(index, 1);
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
    const payload: any = {
      ...form,
      gallery_urls: galleryUrls.value,
      variants: {
        sizes: variantSizes.value,
        wrappings: variantWrappings.value,
      },
      specifications: {
        composition: compositionList.value.filter(c => c.label.trim() && c.value.trim()),
        dimensions: dimensionsList.value.filter(d => d.label.trim() && d.value.trim()),
      },
      stock: Number(stockCount.value) || 0,
      rating: Number(ratingValue.value) || 4.9,
      review_count: Number(reviewCount.value) || 0,
    };

    const updated = await updateProduct(String(product.value!.id), payload);
    toast.success('Perubahan berhasil disimpan');
    if (updated?.slug && updated.slug !== route.params.slug) {
      await router.replace(`/products/${updated.slug}`);
    }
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
    await deleteProduct(String(product.value!.id));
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
  await Promise.all([fetchCategories(), fetchMaterials(), fetchChannels()]);
  await loadProduct();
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
              title="Kembali ke Daftar Produk"
            >
              <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </button>
            <div v-if="!loading && product" class="min-w-0">
              <h1 class="text-base sm:text-2xl font-bold text-gray-900 truncate">{{ product.name }}</h1>
              <p class="text-xs sm:text-sm text-gray-500 hidden sm:block">Detail produk &amp; kustomisasi</p>
            </div>
            <div v-else class="h-6 sm:h-8 w-32 sm:w-48 bg-gray-200 rounded animate-pulse" />
          </div>
          <div v-if="!loading && product" class="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <!-- Edit Lengkap Button -->
            <button
              @click="router.push(`/products/create?edit=${product.slug}`)"
              class="inline-flex items-center gap-1.5 px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl hover:bg-rose-100 transition-colors shadow-sm"
              title="Buka form wizard lengkap untuk produk ini"
            >
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              <span class="hidden sm:inline">Edit Lengkap</span>
            </button>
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
        <ReviewQueue :product-id="product.id" />
        <SeoEditor scope="product" :target="product.id" :fallback="product.name" :description="product.description || ''" />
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
                <div class="flex items-start justify-between gap-4">
                  <div>
                    <h2 class="text-base sm:text-xl font-semibold text-gray-900 mb-1 sm:mb-1.5">{{ product.name }}</h2>
                    <!-- Rating & Reviews in header -->
                    <div class="flex items-center gap-2 mb-3">
                      <div class="flex items-center text-amber-500">
                        <svg class="w-4 h-4 fill-current" viewBox="0 0 20 20">
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                        <span class="text-xs font-bold text-gray-900 ml-1">{{ Number(product.rating || 4.9).toFixed(1) }}</span>
                      </div>
                      <span class="text-xs text-gray-400">({{ product.review_count ?? 128 }} ulasan terverifikasi)</span>
                    </div>
                  </div>
                </div>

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
                <p class="text-xs text-gray-500 mb-1.5 font-medium">Ukuran &amp; Tangkai:</p>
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

            <!-- Specifications Preview Card -->
            <div v-if="parsedSpecs" class="bg-white rounded-xl sm:rounded-2xl border border-gray-200 p-4 sm:p-6 space-y-4">
              <h3 class="text-sm sm:text-base font-semibold text-gray-900">Spesifikasi Flora &amp; Packaging</h3>
              
              <div v-if="parsedSpecs.composition && parsedSpecs.composition.length > 0">
                <p class="text-xs text-gray-500 mb-2 font-medium">Komposisi Flora:</p>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div
                    v-for="(comp, cIdx) in parsedSpecs.composition"
                    :key="cIdx"
                    class="flex items-center justify-between p-2.5 bg-gray-50 rounded-lg text-xs"
                  >
                    <span class="text-gray-500">{{ comp.label }}</span>
                    <span class="font-medium text-gray-900">{{ comp.value }}</span>
                  </div>
                </div>
              </div>

              <div v-if="parsedSpecs.dimensions && parsedSpecs.dimensions.length > 0" class="pt-3 border-t border-gray-100">
                <p class="text-xs text-gray-500 mb-2 font-medium">Dimensi &amp; Packaging:</p>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div
                    v-for="(dim, dIdx) in parsedSpecs.dimensions"
                    :key="dIdx"
                    class="flex items-center justify-between p-2.5 bg-gray-50 rounded-lg text-xs"
                  >
                    <span class="text-gray-500">{{ dim.label }}</span>
                    <span class="font-medium text-gray-900">{{ dim.value }}</span>
                  </div>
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
                <div class="flex justify-between">
                  <span class="text-xs sm:text-sm text-gray-600">Stok Tersedia</span>
                  <span class="text-xs sm:text-sm font-semibold text-emerald-600">{{ product.stock ?? 20 }} unit</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-xs sm:text-sm text-gray-600">Rating Toko</span>
                  <span class="text-xs sm:text-sm font-semibold text-amber-600">★ {{ Number(product.rating || 4.9).toFixed(1) }}</span>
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
            <h2 class="text-base sm:text-lg font-semibold text-gray-900 mb-4 sm:mb-6">Pengaturan Dasar Produk</h2>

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

              <!-- Status, Type & Stock -->
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1.5">Stok Inventaris (Unit)</label>
                  <input
                    v-model.number="stockCount"
                    type="number"
                    min="0"
                    class="w-full px-4 py-2.5 text-sm border border-gray-200 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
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

              <!-- Main Photo -->
              <div>
                <label class="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5">Foto Utama Produk</label>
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
                      @click="openMediaPicker('main')"
                      class="inline-flex items-center gap-2 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white bg-rose-600 rounded-lg hover:bg-rose-700 transition-colors"
                    >
                      <svg class="w-4 h-4 sm:w-5 sm:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      Pilih Foto Utama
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

              <!-- Gallery Photos (Multi-Image) -->
              <div class="pt-4 border-t border-gray-100">
                <div class="flex items-center justify-between mb-2">
                  <label class="block text-xs sm:text-sm font-medium text-gray-700">Galeri Foto Tambahan (Multi-Image)</label>
                  <button
                    type="button"
                    @click="openMediaPicker('gallery')"
                    class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors"
                  >
                    <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                    </svg>
                    Tambah Foto Galeri
                  </button>
                </div>
                
                <div v-if="galleryUrls.length === 0" class="p-4 bg-gray-50 border border-dashed border-gray-200 rounded-xl text-center">
                  <p class="text-xs text-gray-400">Belum ada foto galeri tambahan. Klik tombol di atas untuk menambah.</p>
                </div>
                <div v-else class="grid grid-cols-3 sm:grid-cols-6 gap-3">
                  <div
                    v-for="(img, idx) in galleryUrls"
                    :key="idx"
                    class="relative aspect-square rounded-xl border border-gray-200 overflow-hidden group bg-gray-100"
                  >
                    <img :src="getMediaUrl(img)" class="w-full h-full object-cover" />
                    <button
                      type="button"
                      @click="removeGalleryItem(idx)"
                      class="absolute top-1 right-1 p-1 bg-red-600 text-white rounded-md opacity-0 group-hover:opacity-100 transition-opacity"
                      title="Hapus gambar"
                    >
                      <svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>

              <!-- Pricing & Labor -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 pt-4 border-t border-gray-100">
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
                  <label class="block text-sm font-medium text-gray-700 mb-1.5">Harga Jual Pokok</label>
                  <input
                    v-model.number="form.sellingPrice"
                    type="number"
                    min="0"
                    class="w-full px-4 py-2.5 text-sm border border-gray-200 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              </div>

              <!-- Rating & Review Count -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1.5">Rating Produk (1.0 - 5.0)</label>
                  <input
                    v-model.number="ratingValue"
                    type="number"
                    step="0.1"
                    min="1"
                    max="5"
                    class="w-full px-4 py-2.5 text-sm border border-gray-200 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1.5">Jumlah Ulasan Terverifikasi</label>
                  <input
                    v-model.number="reviewCount"
                    type="number"
                    min="0"
                    class="w-full px-4 py-2.5 text-sm border border-gray-200 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              </div>
            </div>
          </div>

          <!-- Section: Customization Variants -->
          <div class="bg-white rounded-xl sm:rounded-2xl border border-gray-200 p-4 sm:p-6 space-y-6">
            <h2 class="text-base sm:text-lg font-semibold text-gray-900">Kustomisasi Varian Produk</h2>

            <!-- Sizes & Stems -->
            <div>
              <div class="flex items-center justify-between mb-3">
                <label class="block text-xs sm:text-sm font-medium text-gray-700">Varian Ukuran / Jumlah Tangkai</label>
                <button
                  type="button"
                  @click="addVariantSize"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors"
                >
                  <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                  </svg>
                  Tambah Ukuran
                </button>
              </div>

              <div class="space-y-2">
                <div
                  v-for="(vSize, idx) in variantSizes"
                  :key="vSize.id || idx"
                  class="grid grid-cols-1 sm:grid-cols-12 gap-2 p-2.5 bg-gray-50 rounded-xl items-center"
                >
                  <div class="sm:col-span-3">
                    <input
                      v-model="vSize.name"
                      placeholder="Nama (misal: Deluxe)"
                      class="w-full px-3 py-1.5 text-xs border border-gray-200 rounded-lg bg-white"
                    />
                  </div>
                  <div class="sm:col-span-3">
                    <input
                      v-model="vSize.stems"
                      placeholder="Jml Tangkai (20 Tangkai)"
                      class="w-full px-3 py-1.5 text-xs border border-gray-200 rounded-lg bg-white"
                    />
                  </div>
                  <div class="sm:col-span-3">
                    <input
                      v-model.number="vSize.priceModifier"
                      type="number"
                      placeholder="Tambahan Harga (+IDR)"
                      class="w-full px-3 py-1.5 text-xs border border-gray-200 rounded-lg bg-white"
                    />
                  </div>
                  <div class="sm:col-span-2">
                    <input
                      v-model="vSize.diameter"
                      placeholder="Diameter (~45cm)"
                      class="w-full px-3 py-1.5 text-xs border border-gray-200 rounded-lg bg-white"
                    />
                  </div>
                  <div class="sm:col-span-1 text-right">
                    <button
                      type="button"
                      @click="removeVariantSize(idx)"
                      class="p-1.5 text-gray-400 hover:text-red-600 rounded-lg"
                    >
                      <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <!-- Wrappings -->
            <div class="pt-4 border-t border-gray-100">
              <div class="flex items-center justify-between mb-3">
                <label class="block text-xs sm:text-sm font-medium text-gray-700">Pilihan Warna Kertas Wrapping</label>
                <button
                  type="button"
                  @click="addVariantWrapping"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors"
                >
                  <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                  </svg>
                  Tambah Wrapping
                </button>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div
                  v-for="(vWrap, idx) in variantWrappings"
                  :key="idx"
                  class="flex items-center gap-2 p-2 bg-gray-50 rounded-xl"
                >
                  <input
                    v-model="vWrap.color"
                    type="color"
                    class="w-8 h-8 rounded border border-gray-200 cursor-pointer p-0 shrink-0"
                  />
                  <input
                    v-model="vWrap.name"
                    placeholder="Nama Warna (misal: Noir Classic)"
                    class="flex-1 px-3 py-1.5 text-xs border border-gray-200 rounded-lg bg-white"
                  />
                  <button
                    type="button"
                    @click="removeVariantWrapping(idx)"
                    class="p-1 text-gray-400 hover:text-red-600 rounded-lg"
                  >
                    <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            <!-- Specifications: Composition -->
            <div class="pt-4 border-t border-gray-100">
              <div class="flex items-center justify-between mb-3">
                <label class="block text-xs sm:text-sm font-medium text-gray-700">Spesifikasi Komposisi Flora</label>
                <button
                  type="button"
                  @click="addCompositionItem"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors"
                >
                  <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                  </svg>
                  Tambah Komposisi
                </button>
              </div>

              <div class="space-y-2">
                <div
                  v-for="(cItem, idx) in compositionList"
                  :key="idx"
                  class="flex items-center gap-2 p-2 bg-gray-50 rounded-xl"
                >
                  <input
                    v-model="cItem.label"
                    placeholder="Label (Bunga Utama)"
                    class="w-1/3 px-3 py-1.5 text-xs border border-gray-200 rounded-lg bg-white"
                  />
                  <input
                    v-model="cItem.value"
                    placeholder="Keterangan (Mawar Grade AAA)"
                    class="flex-1 px-3 py-1.5 text-xs border border-gray-200 rounded-lg bg-white"
                  />
                  <button
                    type="button"
                    @click="removeCompositionItem(idx)"
                    class="p-1 text-gray-400 hover:text-red-600 rounded-lg"
                  >
                    <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            <!-- Specifications: Dimensions -->
            <div class="pt-4 border-t border-gray-100">
              <div class="flex items-center justify-between mb-3">
                <label class="block text-xs sm:text-sm font-medium text-gray-700">Spesifikasi Dimensi &amp; Packaging</label>
                <button
                  type="button"
                  @click="addDimensionItem"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors"
                >
                  <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                  </svg>
                  Tambah Dimensi
                </button>
              </div>

              <div class="space-y-2">
                <div
                  v-for="(dItem, idx) in dimensionsList"
                  :key="idx"
                  class="flex items-center gap-2 p-2 bg-gray-50 rounded-xl"
                >
                  <input
                    v-model="dItem.label"
                    placeholder="Label (Tinggi Total)"
                    class="w-1/3 px-3 py-1.5 text-xs border border-gray-200 rounded-lg bg-white"
                  />
                  <input
                    v-model="dItem.value"
                    placeholder="Keterangan (± 55 cm)"
                    class="flex-1 px-3 py-1.5 text-xs border border-gray-200 rounded-lg bg-white"
                  />
                  <button
                    type="button"
                    @click="removeDimensionItem(idx)"
                    class="p-1 text-gray-400 hover:text-red-600 rounded-lg"
                  >
                    <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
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

            <div v-if="form.channelEntries?.length" class="mt-3 space-y-2">
              <p class="text-xs text-gray-500">URL toko/checkout per saluran (opsional, dipakai tombol order di storefront)</p>
              <div
                v-for="entry in form.channelEntries"
                :key="entry.channel_id"
                class="flex flex-col sm:flex-row sm:items-center gap-2"
              >
                <span class="text-xs sm:text-sm font-medium text-gray-700 sm:w-28 shrink-0">
                  {{ channels.find(c => c.id === entry.channel_id)?.name || 'Channel' }}
                </span>
                <input
                  v-model="entry.store_url"
                  type="url"
                  placeholder="https://wa.me/628..."
                  class="flex-1 px-3 py-2 text-xs sm:text-sm border border-gray-200 rounded-lg bg-white"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Fallback Not Found -->
      <div v-else class="text-center py-16 bg-white rounded-2xl border border-gray-200 p-8">
        <div class="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg class="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h3 class="text-lg font-bold text-gray-900 mb-2">Produk Tidak Ditemukan</h3>
        <p class="text-sm text-gray-500 mb-6">Produk dengan slug "{{ route.params.slug }}" tidak ditemukan di sistem atau telah dihapus.</p>
        <button
          @click="router.push('/products')"
          class="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-rose-600 rounded-xl hover:bg-rose-700 transition-colors shadow-sm"
        >
          Kembali ke Daftar Produk
        </button>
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