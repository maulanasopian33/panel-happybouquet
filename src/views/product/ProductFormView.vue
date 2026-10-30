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
const { addProduct, updateProduct, fetchProductById, calculateBaseCost, calculateHPP } = useProduct();
const { categories, fetchCategories } = useCategory();
const { materials, fetchMaterials } = useInventory();
const { channels, fetchChannels } = useOrderChannel();
const toast = useToast();

const editId = computed(() => route.query.edit as string | undefined);
const isEditMode = computed(() => !!editId.value);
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
    const payload: any = { ...form };
    if (gbpEnabled.value && gbpLocation.value) {
      payload.gbp_post = true;
      payload.gbp_location = gbpLocation.value;
    }
    if (isEditMode.value) {
      await updateProduct(editId.value!, payload);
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
    const product = await fetchProductById(editId.value!);
    if (product) {
      form.name = product.name;
      form.description = product.description || '';
      form.sellingPrice = Number(product.price) || 0;
      form.categoryId = product.category_id || product.categoryId;
      form.status = product.is_active ? 'active' : 'inactive';
      form.type = product.type || 'ready';
      form.preorder_duration = product.preorder_duration;
      photoPreview.value = product.photo_url || null;
      gbpEnabled.value = product.gbp_posted || false;
      gbpLocation.value = product.gbp_location || '';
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
                  <p class="text-[11px] sm:text-xs text-gray-500 mt-1.5 sm:mt-2">Pilih foto dari Media Library</p>
                </div>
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
