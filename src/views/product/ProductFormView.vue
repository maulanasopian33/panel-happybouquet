<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useProduct } from '@/composables/useProduct';
import { useCategory } from '@/composables/useCategory';
import { useInventory } from '@/composables/useInventory';
import { useOrderChannel } from '@/composables/useOrderChannel';
import { useToast } from '@/composables/useToast';
import { getMediaUrl } from '@/lib/mediaUrl';
import { googleBusinessService } from '@/services/googleBusinessService';
import type { ProductInput, RecipeItem } from '@/types/product';
import type { Material } from '@/types/inventory';
import type { Category } from '@/types/category';
import type { OrderChannel } from '@/types/orderChannel';
import MediaPicker from '@/components/media/MediaPicker.vue';

const router = useRouter();
const route = useRoute();
const { addProduct, updateProduct, fetchProductBySlug, parseCostTemplates, calculateBaseCost, calculateHPP } = useProduct();
const { categories, fetchCategories } = useCategory();
const { materials, fetchMaterials } = useInventory();
const { channels, fetchChannels } = useOrderChannel();
const toast = useToast();

const editSlug = computed(() => route.query.edit as string | undefined);
const editProductId = ref<string | null>(null);
const isEditMode = computed(() => !!editSlug.value);
const currentStep = ref(1);
const submitting = ref(false);

// Form state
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

// Multi-image, Variants, Specs & Stock
const galleryUrls = ref<string[]>([]);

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

const variantSizes = ref<VariantSize[]>([
  { id: 'standard', name: 'Standard', stems: '20 Tangkai', priceModifier: 0, diameter: 'Diameter ~45cm' },
  { id: 'grand', name: 'Grand Luxe', stems: '35 Tangkai', priceModifier: 250000, diameter: 'Diameter ~60cm' },
  { id: 'sovereign', name: 'Sovereign', stems: '50 Tangkai', priceModifier: 550000, diameter: 'Diameter ~75cm' },
]);

const variantWrappings = ref<VariantWrapping[]>([
  { name: 'Classic Matte Noir', color: '#171719' },
  { name: 'Pure Pearl White', color: '#ebe7df' },
  { name: 'Emerald Forest', color: '#1b3b2b' },
  { name: 'Royal Champagne Gold', color: '#c5a059' },
]);

const stockCount = ref<number>(20);
const ratingValue = ref<number>(4.9);
const reviewCount = ref<number>(128);

const compositionList = ref<{ label: string; value: string }[]>([
  { label: 'Bunga Utama', value: 'Mawar Grade AAA' },
  { label: 'Bunga Aksen', value: "Baby's Breath Putih Kering Premium" },
  { label: 'Dedaunan Aromatik', value: 'Eucalyptus Cinerea & Italian Ruscus' },
  { label: 'Nutrisi & Hidrasi', value: 'Florist Water Sponge dengan Floral Food' },
]);

const dimensionsList = ref<{ label: string; value: string }[]>([
  { label: 'Tinggi Total', value: '± 55 cm' },
  { label: 'Diameter Buket', value: '± 45 cm' },
  { label: 'Material Pembungkus', value: 'Matte Korean Waterproof Paper 120gsm' },
  { label: 'Finishing Aksen', value: 'Pita Satin Champagne Gold' },
]);

// GBP state
const gbpEnabled = ref(false);
const gbpLocation = ref('');
const gbpLocations = ref<any[]>([]);
const gbpConnected = ref(false);
const loadingGbpLocations = ref(false);

// Validation
const errors = reactive<Record<string, string>>({});

const step1Fields = ['name', 'categoryId', 'preorder_duration'];
const step3Fields = ['sellingPrice'];

const validate = (step?: number) => {
  const targetStep = step || currentStep.value;
  const newErrors: Record<string, string> = {};

  if (targetStep === 1) {
    if (!form.name || form.name.trim().length < 3) {
      newErrors.name = 'Nama produk minimal 3 karakter';
    }
    if (!form.categoryId) {
      newErrors.categoryId = 'Kategori harus dipilih';
    }
    if (form.type === 'preorder' && (!form.preorder_duration || form.preorder_duration <= 0)) {
      newErrors.preorder_duration = 'Durasi pre-order harus diisi';
    }
  }

  if (targetStep === 3) {
    if (!form.sellingPrice || form.sellingPrice <= 0) {
      newErrors.sellingPrice = 'Harga jual harus lebih dari 0';
    }
  }

  const fields = targetStep === 1 ? step1Fields : step3Fields;
  fields.forEach(f => { if (!(f in newErrors)) delete errors[f]; });
  Object.assign(errors, newErrors);
  return Object.keys(newErrors).length === 0;
};

// Computed
const baseCost = computed(() => calculateBaseCost(form.recipe || [], materials.value));
const totalHPP = computed(() => calculateHPP(baseCost.value, form.laborCost || 0));
const profitMargin = computed(() => {
  if (form.sellingPrice <= 0) return 0;
  return ((form.sellingPrice - totalHPP.value) / form.sellingPrice) * 100;
});

const formatPrice = (price: number | undefined) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price || 0);
};

// Methods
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

const nextStep = () => {
  if (!validate()) return;
  if (currentStep.value < 3) currentStep.value++;
};

const prevStep = () => {
  if (currentStep.value > 1) currentStep.value--;
};

const handleSubmit = async () => {
  const step1Valid = validate(1);
  const step3Valid = validate(3);
  if (!step1Valid || !step3Valid) {
    toast.error('Mohon lengkapi form dengan benar');
    return;
  }

  submitting.value = true;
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
    if (gbpEnabled.value && gbpLocation.value) {
      payload.gbp_post = true;
      payload.gbp_location = gbpLocation.value;
    }
    if (isEditMode.value) {
      await updateProduct(editProductId.value!, payload);
      toast.success('Produk berhasil diupdate');
    } else {
      await addProduct(payload);
      toast.success('Produk berhasil ditambahkan');
    }
    router.push('/products');
  } catch (e: any) {
    toast.error(e.message || 'Gagal menyimpan produk');
  } finally {
    submitting.value = false;
  }
};

onMounted(async () => {
  await Promise.all([fetchCategories(), fetchMaterials(), fetchChannels()]);

  if (isEditMode.value) {
    const product = await fetchProductBySlug(editSlug.value!);
    if (product) {
      editProductId.value = String(product.id);
      form.name = product.name;
      form.description = product.description || '';
      form.sellingPrice = Number(product.price) || 0;
      form.categoryId = product.category_id || product.categoryId;
      form.status = product.is_active ? 'active' : 'inactive';
      form.type = product.type || 'ready';
      form.preorder_duration = product.preorder_duration;
      form.photo_url = product.photo_url || null;
      photoPreview.value = product.photo_url || null;
      form.channelEntries = (product.orderChannels || []).map((oc: any) => ({
        channel_id: oc.id,
        store_url: oc.ProductOrderChannel?.store_url || '',
      }));

      const parsedCosts = parseCostTemplates(product.costTemplates, materials.value);
      form.recipe = parsedCosts.recipe;
      form.laborCost = parsedCosts.laborCost;
      gbpEnabled.value = product.gbp_posted || false;
      gbpLocation.value = product.gbp_location || '';

      // Populate customizations
      if (product.gallery_urls && Array.isArray(product.gallery_urls)) {
        galleryUrls.value = [...product.gallery_urls];
      }
      if (product.variants) {
        const v = typeof product.variants === 'string' ? JSON.parse(product.variants) : product.variants;
        if (Array.isArray(v?.sizes) && v.sizes.length > 0) variantSizes.value = v.sizes;
        if (Array.isArray(v?.wrappings) && v.wrappings.length > 0) variantWrappings.value = v.wrappings;
      }
      if (product.specifications) {
        const s = typeof product.specifications === 'string' ? JSON.parse(product.specifications) : product.specifications;
        if (Array.isArray(s?.composition) && s.composition.length > 0) compositionList.value = s.composition;
        if (Array.isArray(s?.dimensions) && s.dimensions.length > 0) dimensionsList.value = s.dimensions;
      }
      if (product.stock !== undefined && product.stock !== null) {
        stockCount.value = Number(product.stock);
      }
      if (product.rating !== undefined && product.rating !== null) {
        ratingValue.value = Number(product.rating);
      }
      if (product.review_count !== undefined && product.review_count !== null) {
        reviewCount.value = Number(product.review_count);
      }
    }
  }

  try {
    const status = await googleBusinessService.getStatus();
    gbpConnected.value = status.connected;
    if (gbpConnected.value) {
      loadingGbpLocations.value = true;
      const locs = await googleBusinessService.listLocations();
      gbpLocations.value = Array.isArray(locs) ? locs : [];
    }
  } catch {
    gbpConnected.value = false;
  } finally {
    loadingGbpLocations.value = false;
  }
});
</script>

<template>
  <div class="min-h-screen bg-gray-50">
    <!-- Header -->
    <div class="bg-white border-b border-gray-200 sticky top-0 z-20">
      <div class="max-w-4xl mx-auto px-3 sm:px-4 lg:px-8 py-3 sm:py-4">
        <div class="flex items-center gap-3 sm:gap-4">
          <button
            @click="router.push('/products')"
            class="p-1.5 sm:p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <div>
            <h1 class="text-lg sm:text-2xl font-bold text-gray-900">
              {{ isEditMode ? 'Edit Produk' : 'Produk Baru' }}
            </h1>
          </div>
        </div>
      </div>
    </div>

    <div class="max-w-4xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-6">
      <!-- Steps -->
      <div class="mb-6 sm:mb-8">
        <div class="flex items-center justify-between">
          <div
            v-for="step in 3"
            :key="step"
            :class="[
              'flex items-center gap-1.5 sm:gap-2',
              step <= currentStep ? 'text-rose-600' : 'text-gray-400'
            ]"
          >
            <div
              :class="[
                'w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs sm:text-sm font-medium transition-colors',
                step < currentStep ? 'bg-rose-600 text-white' : step === currentStep ? 'bg-rose-100 text-rose-600' : 'bg-gray-100 text-gray-400'
              ]"
            >
              <svg v-if="step < currentStep" class="w-4 h-4 sm:w-5 sm:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
              </svg>
              <span v-else>{{ step }}</span>
            </div>
            <span class="text-xs sm:text-sm font-medium hidden sm:block">
              {{ step === 1 ? 'Informasi' : step === 2 ? 'Resep' : 'Harga' }}
            </span>
          </div>
        </div>
      </div>

      <!-- Step 1: Basic Info -->
      <div v-show="currentStep === 1" class="space-y-4 sm:space-y-6">
        <div class="bg-white rounded-xl sm:rounded-2xl border border-gray-200 p-4 sm:p-6">
          <h2 class="text-base sm:text-lg font-semibold text-gray-900 mb-4 sm:mb-6">Informasi Dasar</h2>

          <div class="space-y-4 sm:space-y-5">
            <!-- Name -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1.5">
                Nama Produk <span class="text-red-500">*</span>
              </label>
              <input
                v-model="form.name"
                type="text"
                :class="[
                  'w-full px-4 py-2.5 text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 transition-colors',
                  errors.name ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-gray-50'
                ]"
                placeholder="Masukkan nama produk"
              />
              <p v-if="errors.name" class="mt-1 text-sm text-red-600">{{ errors.name }}</p>
            </div>

            <!-- Category -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1.5">
                Kategori <span class="text-red-500">*</span>
              </label>
              <select
                v-model="form.categoryId"
                :class="[
                  'w-full px-4 py-2.5 text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 transition-colors',
                  errors.categoryId ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-gray-50'
                ]"
              >
                <option :value="null">Pilih Kategori</option>
                <option v-for="cat in categories" :key="cat.id" :value="cat.id">
                  {{ cat.name }}
                </option>
              </select>
              <p v-if="errors.categoryId" class="mt-1 text-sm text-red-600">{{ errors.categoryId }}</p>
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
                <label class="block text-sm font-medium text-gray-700 mb-1.5">Stok Inventaris</label>
                <input
                  v-model.number="stockCount"
                  type="number"
                  min="0"
                  class="w-full px-4 py-2.5 text-sm border border-gray-200 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                  placeholder="Jumlah stok produk"
                />
              </div>
            </div>

            <!-- Preorder Duration -->
            <div v-if="form.type === 'preorder'">
              <label class="block text-sm font-medium text-gray-700 mb-1.5">
                Durasi Pre-order (hari) <span class="text-red-500">*</span>
              </label>
              <input
                v-model.number="form.preorder_duration"
                type="number"
                :class="[
                  'w-full px-4 py-2.5 text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 transition-colors',
                  errors.preorder_duration ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-gray-50'
                ]"
                placeholder="Masukkan durasi"
                min="1"
              />
              <p v-if="errors.preorder_duration" class="mt-1 text-sm text-red-600">{{ errors.preorder_duration }}</p>
            </div>

            <!-- Description -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1.5">Deskripsi</label>
              <textarea
                v-model="form.description"
                rows="3"
                class="w-full px-4 py-2.5 text-sm border border-gray-200 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 resize-none"
                placeholder="Deskripsi produk (opsional)"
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
                  <p class="text-[11px] sm:text-xs text-gray-500 mt-1.5 sm:mt-2">Foto cover utama yang tampil di katalog.</p>
                </div>
              </div>
            </div>

            <!-- Multi Image (Gallery) -->
            <div class="pt-4 border-t border-gray-100">
              <div class="flex items-center justify-between mb-2">
                <div>
                  <label class="block text-xs sm:text-sm font-medium text-gray-700">Galeri Foto Tambahan (Multi-Image)</label>
                  <p class="text-[11px] sm:text-xs text-gray-500">Tampilkan berbagai sudut buket di galeri thumbnail storefront.</p>
                </div>
                <button
                  type="button"
                  @click="openMediaPicker('gallery')"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors"
                >
                  <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                  </svg>
                  Tambah Foto
                </button>
              </div>

              <!-- Gallery Grid -->
              <div v-if="galleryUrls.length > 0" class="grid grid-cols-3 sm:grid-cols-6 gap-3 mt-3">
                <div
                  v-for="(img, idx) in galleryUrls"
                  :key="idx"
                  class="relative aspect-square rounded-xl border border-gray-200 overflow-hidden group bg-gray-50"
                >
                  <img :src="getMediaUrl(img)" class="w-full h-full object-cover" />
                  <button
                    type="button"
                    @click="removeGalleryItem(idx)"
                    class="absolute top-1 right-1 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center opacity-90 hover:opacity-100 transition-opacity shadow-sm"
                    title="Hapus foto"
                  >
                    <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
              <div v-else class="text-xs text-gray-400 italic py-2">
                Belum ada foto galeri tambahan. Klik "+ Tambah Foto" untuk menambahkan.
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

        <!-- Product Variants (Sizes & Wrappings) -->
        <div class="bg-white rounded-xl sm:rounded-2xl border border-gray-200 p-4 sm:p-6 space-y-6">
          <div>
            <h2 class="text-base sm:text-lg font-semibold text-gray-900 mb-1">Varian Produk (Ukuran & Kertas Wrapping)</h2>
            <p class="text-xs text-gray-500">Konfigurasikan pilihan tangkai/ukuran dan varian warna wrapping yang dapat dipilih pelanggan di detail produk.</p>
          </div>

          <!-- 1. Varian Ukuran / Tangkai -->
          <div>
            <div class="flex items-center justify-between mb-3">
              <h3 class="text-sm font-semibold text-gray-800 flex items-center gap-1.5">
                <span class="w-2 h-2 rounded-full bg-rose-500"></span> Pilihan Ukuran / Jumlah Tangkai
              </h3>
              <button
                type="button"
                @click="addVariantSize"
                class="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors"
              >
                <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                </svg>
                Tambah Ukuran
              </button>
            </div>

            <div class="space-y-2">
              <div
                v-for="(s, sIdx) in variantSizes"
                :key="s.id || sIdx"
                class="grid grid-cols-1 sm:grid-cols-12 gap-2 p-2.5 bg-gray-50 rounded-xl items-center border border-gray-100"
              >
                <div class="sm:col-span-3">
                  <label class="block text-[10px] text-gray-500 font-medium mb-0.5">Nama Varian</label>
                  <input
                    v-model="s.name"
                    type="text"
                    placeholder="Contoh: Grand Luxe"
                    class="w-full px-2.5 py-1.5 text-xs bg-white border border-gray-200 rounded-lg focus:ring-1 focus:ring-rose-500"
                  />
                </div>
                <div class="sm:col-span-3">
                  <label class="block text-[10px] text-gray-500 font-medium mb-0.5">Jumlah Tangkai</label>
                  <input
                    v-model="s.stems"
                    type="text"
                    placeholder="Contoh: 35 Tangkai"
                    class="w-full px-2.5 py-1.5 text-xs bg-white border border-gray-200 rounded-lg focus:ring-1 focus:ring-rose-500"
                  />
                </div>
                <div class="sm:col-span-3">
                  <label class="block text-[10px] text-gray-500 font-medium mb-0.5">Modifier Harga (+Rp)</label>
                  <input
                    v-model.number="s.priceModifier"
                    type="number"
                    min="0"
                    placeholder="0"
                    class="w-full px-2.5 py-1.5 text-xs bg-white border border-gray-200 rounded-lg focus:ring-1 focus:ring-rose-500"
                  />
                </div>
                <div class="sm:col-span-2">
                  <label class="block text-[10px] text-gray-500 font-medium mb-0.5">Diameter</label>
                  <input
                    v-model="s.diameter"
                    type="text"
                    placeholder="~60cm"
                    class="w-full px-2.5 py-1.5 text-xs bg-white border border-gray-200 rounded-lg focus:ring-1 focus:ring-rose-500"
                  />
                </div>
                <div class="sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    @click="removeVariantSize(sIdx)"
                    class="p-1.5 text-gray-400 hover:text-red-600 rounded-lg transition-colors"
                    title="Hapus ukuran"
                  >
                    <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- 2. Varian Warna Wrapping -->
          <div class="pt-4 border-t border-gray-100">
            <div class="flex items-center justify-between mb-3">
              <h3 class="text-sm font-semibold text-gray-800 flex items-center gap-1.5">
                <span class="w-2 h-2 rounded-full bg-rose-500"></span> Pilihan Warna Kertas Wrapping
              </h3>
              <button
                type="button"
                @click="addVariantWrapping"
                class="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors"
              >
                <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                </svg>
                Tambah Warna
              </button>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div
                v-for="(w, wIdx) in variantWrappings"
                :key="wIdx"
                class="flex items-center gap-2 p-2 bg-gray-50 rounded-xl border border-gray-100"
              >
                <input
                  v-model="w.color"
                  type="color"
                  class="w-8 h-8 rounded-lg border border-gray-200 cursor-pointer p-0.5 bg-white shrink-0"
                />
                <input
                  v-model="w.name"
                  type="text"
                  placeholder="Nama Warna (Contoh: Pure Pearl White)"
                  class="flex-1 px-2.5 py-1.5 text-xs bg-white border border-gray-200 rounded-lg focus:ring-1 focus:ring-rose-500"
                />
                <button
                  type="button"
                  @click="removeVariantWrapping(wIdx)"
                  class="p-1.5 text-gray-400 hover:text-red-600 rounded-lg transition-colors shrink-0"
                  title="Hapus warna"
                >
                  <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Rating, Ulasan & Spesifikasi Flora -->
        <div class="bg-white rounded-xl sm:rounded-2xl border border-gray-200 p-4 sm:p-6 space-y-6">
          <div>
            <h2 class="text-base sm:text-lg font-semibold text-gray-900 mb-1">Rating & Spesifikasi Detail</h2>
            <p class="text-xs text-gray-500">Sesuaikan rating toko serta tab komposisi flora dan dimensi packaging buket.</p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Rating Toko (1.0 - 5.0)</label>
              <input
                v-model.number="ratingValue"
                type="number"
                step="0.1"
                min="1"
                max="5"
                class="w-full px-3 py-2 text-xs sm:text-sm border border-gray-200 bg-gray-50 rounded-xl focus:ring-2 focus:ring-rose-500"
              />
            </div>
            <div>
              <label class="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Jumlah Ulasan Terverifikasi</label>
              <input
                v-model.number="reviewCount"
                type="number"
                min="0"
                class="w-full px-3 py-2 text-xs sm:text-sm border border-gray-200 bg-gray-50 rounded-xl focus:ring-2 focus:ring-rose-500"
              />
            </div>
          </div>

          <!-- Komposisi Flora -->
          <div class="pt-4 border-t border-gray-100">
            <div class="flex items-center justify-between mb-2">
              <h3 class="text-xs sm:text-sm font-semibold text-gray-800">Komposisi Flora & Dedaunan</h3>
              <button
                type="button"
                @click="addCompositionItem"
                class="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors"
              >
                + Tambah Item
              </button>
            </div>
            <div class="space-y-2">
              <div
                v-for="(comp, cIdx) in compositionList"
                :key="cIdx"
                class="flex items-center gap-2"
              >
                <input
                  v-model="comp.label"
                  placeholder="Label (Contoh: Bunga Utama)"
                  class="w-1/3 px-2.5 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-lg"
                />
                <input
                  v-model="comp.value"
                  placeholder="Keterangan (Contoh: Mawar Merah Grade AAA)"
                  class="flex-1 px-2.5 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-lg"
                />
                <button
                  type="button"
                  @click="removeCompositionItem(cIdx)"
                  class="p-1.5 text-gray-400 hover:text-red-600"
                >
                  <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          <!-- Dimensi & Packaging -->
          <div class="pt-4 border-t border-gray-100">
            <div class="flex items-center justify-between mb-2">
              <h3 class="text-xs sm:text-sm font-semibold text-gray-800">Dimensi & Material Packaging</h3>
              <button
                type="button"
                @click="addDimensionItem"
                class="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors"
              >
                + Tambah Dimensi
              </button>
            </div>
            <div class="space-y-2">
              <div
                v-for="(dim, dIdx) in dimensionsList"
                :key="dIdx"
                class="flex items-center gap-2"
              >
                <input
                  v-model="dim.label"
                  placeholder="Label (Contoh: Tinggi Total)"
                  class="w-1/3 px-2.5 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-lg"
                />
                <input
                  v-model="dim.value"
                  placeholder="Keterangan (Contoh: ± 55 cm)"
                  class="flex-1 px-2.5 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-lg"
                />
                <button
                  type="button"
                  @click="removeDimensionItem(dIdx)"
                  class="p-1.5 text-gray-400 hover:text-red-600"
                >
                  <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Google Business Profile -->
        <div class="bg-white rounded-xl sm:rounded-2xl border border-gray-200 p-4 sm:p-6">
          <div class="flex items-center gap-2 mb-3 sm:mb-4">
            <svg class="w-5 h-5 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z"/>
              <path d="M12 7v5l3 3"/>
            </svg>
            <h2 class="text-base sm:text-lg font-semibold text-gray-900">Google Maps</h2>
          </div>

          <div v-if="!gbpConnected" class="p-3 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-700">
            Google Business Profile belum terhubung.
            <router-link to="/settings/google-business" class="font-medium underline">Hubungkan sekarang</router-link>
          </div>

          <div v-else class="space-y-4">
            <label class="flex items-center gap-3 p-3 border rounded-xl cursor-pointer transition-colors"
              :class="gbpEnabled ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'">
              <input type="checkbox" v-model="gbpEnabled"
                class="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
              <div>
                <span class="text-sm font-medium text-gray-700">Posting ke Google Maps</span>
                <p class="text-xs text-gray-500">Produk akan muncul sebagai postingan di Google Business Profile</p>
              </div>
            </label>

            <div v-if="gbpEnabled">
              <label class="block text-sm font-medium text-gray-700 mb-1.5">Pilih Lokasi</label>
              <select v-model="gbpLocation"
                class="w-full px-4 py-2.5 text-sm border border-gray-200 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">Pilih lokasi toko</option>
                <option v-for="loc in gbpLocations" :key="loc.name" :value="loc.name">
                  {{ loc.title || loc.storefrontAddress?.addressLines?.join(', ') || loc.name }}
                </option>
              </select>
              <p v-if="loadingGbpLocations" class="text-xs text-gray-400 mt-1">Memuat lokasi...</p>
              <div v-if="gbpEnabled && !gbpLocation" class="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded-lg text-xs text-yellow-700">
                Pilih lokasi agar produk bisa diposting ke Google Maps
              </div>
            </div>

            <div v-if="isEditMode && gbpEnabled && gbpLocation" class="p-3 bg-green-50 border border-green-200 rounded-xl text-sm text-green-700 flex items-center gap-2">
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/>
              </svg>
              Produk akan diposting ulang ke Google Maps saat disimpan
            </div>
          </div>
        </div>
      </div>

      <!-- Step 2: Recipe -->
      <div v-show="currentStep === 2" class="space-y-4 sm:space-y-6">
        <div class="bg-white rounded-xl sm:rounded-2xl border border-gray-200 p-4 sm:p-6">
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
      </div>

      <!-- Step 3: Pricing -->
      <div v-show="currentStep === 3" class="space-y-4 sm:space-y-6">
        <div class="bg-white rounded-xl sm:rounded-2xl border border-gray-200 p-4 sm:p-6">
          <h2 class="text-base sm:text-lg font-semibold text-gray-900 mb-4 sm:mb-6">Harga & Profit</h2>

          <div class="space-y-4 sm:space-y-5">
            <!-- Labor Cost -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1.5">Biaya Jasa / Tenaga Kerja</label>
              <input
                v-model.number="form.laborCost"
                type="number"
                min="0"
                class="w-full px-4 py-2.5 text-sm border border-gray-200 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                placeholder="Masukkan biaya jasa"
              />
            </div>

            <!-- Selling Price -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1.5">
                Harga Jual <span class="text-red-500">*</span>
              </label>
              <input
                v-model.number="form.sellingPrice"
                type="number"
                min="0"
                :class="[
                  'w-full px-4 py-2.5 text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 transition-colors',
                  errors.sellingPrice ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-gray-50'
                ]"
                placeholder="Masukkan harga jual"
              />
              <p v-if="errors.sellingPrice" class="mt-1 text-sm text-red-600">{{ errors.sellingPrice }}</p>
            </div>
          </div>

          <!-- Summary Card -->
          <div class="mt-6 sm:mt-8 p-3 sm:p-4 bg-gradient-to-r from-rose-50 to-pink-50 rounded-xl border border-rose-100">
            <h3 class="text-xs sm:text-sm font-medium text-gray-700 mb-3 sm:mb-4">Ringkasan</h3>
            <div class="space-y-2.5 sm:space-y-3">
              <div class="flex items-center justify-between">
                <span class="text-xs sm:text-sm text-gray-600">Biaya Bahan:</span>
                <span class="text-xs sm:text-sm font-medium text-gray-900">{{ formatPrice(baseCost) }}</span>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-xs sm:text-sm text-gray-600">Biaya Jasa:</span>
                <span class="text-xs sm:text-sm font-medium text-gray-900">{{ formatPrice(form.laborCost || 0) }}</span>
              </div>
              <div class="border-t border-rose-200 pt-2.5 sm:pt-3">
                <div class="flex items-center justify-between">
                  <span class="text-xs sm:text-sm font-medium text-gray-700">Total HPP:</span>
                  <span class="text-sm sm:text-lg font-bold text-gray-900">{{ formatPrice(totalHPP) }}</span>
                </div>
              </div>
              <div class="border-t border-rose-200 pt-2.5 sm:pt-3">
                <div class="flex items-center justify-between">
                  <span class="text-xs sm:text-sm font-medium text-gray-700">Harga Jual:</span>
                  <span class="text-sm sm:text-lg font-bold text-rose-600">{{ formatPrice(form.sellingPrice) }}</span>
                </div>
              </div>
              <div class="border-t border-rose-200 pt-2.5 sm:pt-3">
                <div class="flex items-center justify-between">
                  <span class="text-xs sm:text-sm font-medium text-gray-700">Profit Margin:</span>
                  <span
                    :class="[
                      'text-sm sm:text-lg font-bold',
                      profitMargin >= 0 ? 'text-green-600' : 'text-red-600'
                    ]"
                  >
                    {{ profitMargin.toFixed(1) }}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Navigation Buttons -->
      <div class="mt-4 sm:mt-6 flex items-center justify-between">
        <button
          v-if="currentStep > 1"
          @click="prevStep"
          class="px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors"
        >
          Sebelumnya
        </button>
        <div v-else />

        <div class="flex gap-2 sm:gap-3">
          <button
            @click="router.push('/products')"
            class="px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors"
          >
            Batal
          </button>
          <button
            v-if="currentStep < 3"
            @click="nextStep"
            class="px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-medium text-white bg-rose-600 rounded-xl hover:bg-rose-700 transition-colors"
          >
            Selanjutnya
          </button>
          <button
            v-else
            @click="handleSubmit"
            :disabled="submitting"
            class="px-4 sm:px-6 py-2 sm:py-2.5 text-xs sm:text-sm font-medium text-white bg-rose-600 rounded-xl hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {{ submitting ? 'Menyimpan...' : (isEditMode ? 'Simpan' : 'Buat Produk') }}
          </button>
        </div>
      </div>
    </div>
  </div>

  <MediaPicker
    :show="showMediaPicker"
    @select="handleMediaSelect"
    @close="showMediaPicker = false"
  />
</template>
