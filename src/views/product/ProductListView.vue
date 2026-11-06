<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useProduct } from '@/composables/useProduct';
import { useCategory } from '@/composables/useCategory';
import { useToast } from '@/composables/useToast';
import { getMediaUrl } from '@/lib/mediaUrl';
import ProductCard from '@/components/product/ProductCard.vue';
import SearchInput from '@/components/common/SearchInput.vue';
import EmptyState from '@/components/common/EmptyState.vue';
import ConfirmModal from '@/components/common/ConfirmModal.vue';
import PageHeader from '@/components/PageHeader.vue';
import { 
  Plus, 
  Search, 
  Filter, 
  ChevronUp, 
  ChevronDown, 
  ChevronLeft,
  ChevronRight,
  Grid, 
  List,
  Trash2,
  Eye,
  Check,
  X,
  MoreHorizontal
} from 'lucide-vue-next';

const router = useRouter();
const { products, loading, error, fetchProducts, deleteProduct, bulkDeleteProducts } = useProduct();
const { categories, fetchCategories } = useCategory();
const toast = useToast();

// State
const searchQuery = ref('');
const activeCategory = ref<number | null>(null);
const activeStatus = ref<'all' | 'active' | 'inactive'>('all');
const activeType = ref<'all' | 'ready' | 'preorder'>('all');
const viewMode = ref<'grid' | 'list'>('grid');
const currentPage = ref(1);
const itemsPerPage = 12;
const sortBy = ref<'name' | 'price' | 'created'>('created');
const sortOrder = ref<'asc' | 'desc'>('desc');

// Bulk selection
const selectedIds = ref<Set<string | number>>(new Set());
const showBulkDeleteModal = ref(false);
const bulkDeleting = ref(false);

// Delete modal
const showDeleteModal = ref(false);
const productToDelete = ref<string | number | null>(null);
const deleting = ref(false);

// Computed
const filteredProducts = computed(() => {
  let result = [...products.value];

  // Search
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase();
    result = result.filter(p => p.name.toLowerCase().includes(query));
  }

  // Category filter
  if (activeCategory.value) {
    result = result.filter(p => p.category_id === activeCategory.value);
  }

  // Status filter
  if (activeStatus.value !== 'all') {
    const isActive = activeStatus.value === 'active';
    result = result.filter(p => p.is_active === isActive);
  }

  // Type filter
  if (activeType.value !== 'all') {
    result = result.filter(p => p.type === activeType.value);
  }

  // Sort
  result.sort((a, b) => {
    let comparison = 0;
    if (sortBy.value === 'name') {
      comparison = a.name.localeCompare(b.name);
    } else if (sortBy.value === 'price') {
      comparison = (a.price || 0) - (b.price || 0);
    } else {
      comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    }
    return sortOrder.value === 'asc' ? comparison : -comparison;
  });

  return result;
});

const totalPages = computed(() => Math.ceil(filteredProducts.value.length / itemsPerPage));

const paginatedProducts = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage;
  return filteredProducts.value.slice(start, start + itemsPerPage);
});

const selectedCount = computed(() => selectedIds.value.size);
const allSelected = computed(() => {
  if (paginatedProducts.value.length === 0) return false;
  return paginatedProducts.value.every(p => selectedIds.value.has(p.id));
});

const breadcrumbs = computed(() => [
  { name: 'Dashboard', path: '/' },
  { name: 'Produk', path: '/products' },
]);

// Methods
const formatPrice = (price: number | undefined) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price || 0);
};

const toggleSelectAll = () => {
  if (allSelected.value) {
    paginatedProducts.value.forEach(p => selectedIds.value.delete(p.id));
  } else {
    paginatedProducts.value.forEach(p => selectedIds.value.add(p.id));
  }
};

const toggleSelect = (id: string | number) => {
  if (selectedIds.value.has(id)) {
    selectedIds.value.delete(id);
  } else {
    selectedIds.value.add(id);
  }
};

const clearSelection = () => {
  selectedIds.value.clear();
};

const confirmDelete = (id: string | number) => {
  productToDelete.value = id;
  showDeleteModal.value = true;
};

const handleDelete = async () => {
  if (!productToDelete.value) return;
  deleting.value = true;
  try {
    await deleteProduct(productToDelete.value);
    toast.success('Produk berhasil dihapus');
  } catch (e: any) {
    toast.error(e.message || 'Gagal menghapus produk');
  } finally {
    deleting.value = false;
    showDeleteModal.value = false;
    productToDelete.value = null;
  }
};

const confirmBulkDelete = () => {
  if (selectedIds.value.size === 0) return;
  showBulkDeleteModal.value = true;
};

const handleBulkDelete = async () => {
  bulkDeleting.value = true;
  try {
    const ids = Array.from(selectedIds.value);
    await bulkDeleteProducts(ids);
    toast.success(`${ids.length} produk berhasil dihapus`);
    clearSelection();
  } catch (e: any) {
    toast.error(e.message || 'Gagal menghapus produk');
  } finally {
    bulkDeleting.value = false;
    showBulkDeleteModal.value = false;
  }
};

const goToCreate = () => {
  router.push('/products/create');
};

const goToDetail = (id: string | number) => {
  const slug = products.value.find((p) => String(p.id) === String(id))?.slug;
  if (!slug) {
    toast.error('Produk tidak memiliki slug');
    return;
  }
  router.push(`/products/${slug}`);
};

const toggleSort = (field: typeof sortBy.value) => {
  if (sortBy.value === field) {
    sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc';
  } else {
    sortBy.value = field;
    sortOrder.value = 'asc';
  }
};

// Watch for filter changes to reset page
watch([searchQuery, activeCategory, activeStatus, activeType], () => {
  currentPage.value = 1;
});

onMounted(() => {
  fetchProducts();
  fetchCategories();
});
</script>

<template>
  <div class="space-y-6 animate-fade-in">
    <!-- Page Header -->
    <PageHeader 
      title="Produk" 
      subtitle="Kelola produk toko Anda"
      :breadcrumbs="breadcrumbs"
    >
      <template #actions>
        <button @click="goToCreate" class="btn-primary">
          <Plus class="w-4 h-4" />
          Produk Baru
        </button>
      </template>
    </PageHeader>

    <!-- Filters & Toolbar -->
    <div class="card">
      <div class="card-body">
        <div class="flex flex-col gap-4">
          <!-- Search -->
          <div class="relative">
            <SearchInput v-model="searchQuery" placeholder="Cari nama produk..." />
          </div>

          <!-- Filters row -->
          <div class="flex flex-wrap gap-3">
            <!-- Category -->
            <select
              v-model="activeCategory"
              class="select flex-1 min-w-[180px]"
            >
              <option :value="null">Kategori</option>
              <option v-for="cat in categories" :key="cat.id" :value="cat.id">
                {{ cat.name }}
              </option>
            </select>

            <!-- Status -->
            <select
              v-model="activeStatus"
              class="select flex-1 min-w-[140px]"
            >
              <option value="all">Status</option>
              <option value="active">Aktif</option>
              <option value="inactive">Draft</option>
            </select>

            <!-- Type -->
            <select
              v-model="activeType"
              class="select flex-1 min-w-[140px]"
            >
              <option value="all">Tipe</option>
              <option value="ready">Ready Stock</option>
              <option value="preorder">Pre-order</option>
            </select>

            <!-- Sort -->
            <div class="flex items-center gap-2">
              <button
                @click="toggleSort('name')"
                :class="[
                  'btn btn-secondary btn-sm flex items-center gap-1.5',
                  sortBy === 'name' ? 'bg-primary-50 text-primary-700 border-primary-200 dark:bg-primary-900/30 dark:text-primary-400 dark:border-primary-800' : ''
                ]"
              >
                Nama
                <ChevronUp v-if="sortBy === 'name' && sortOrder === 'asc'" class="w-3.5 h-3.5" />
                <ChevronDown v-else-if="sortBy === 'name' && sortOrder === 'desc'" class="w-3.5 h-3.5" />
              </button>
              <button
                @click="toggleSort('price')"
                :class="[
                  'btn btn-secondary btn-sm flex items-center gap-1.5',
                  sortBy === 'price' ? 'bg-primary-50 text-primary-700 border-primary-200 dark:bg-primary-900/30 dark:text-primary-400 dark:border-primary-800' : ''
                ]"
              >
                Harga
                <ChevronUp v-if="sortBy === 'price' && sortOrder === 'asc'" class="w-3.5 h-3.5" />
                <ChevronDown v-else-if="sortBy === 'price' && sortOrder === 'desc'" class="w-3.5 h-3.5" />
              </button>
              <button
                @click="toggleSort('created')"
                :class="[
                  'btn btn-secondary btn-sm flex items-center gap-1.5',
                  sortBy === 'created' ? 'bg-primary-50 text-primary-700 border-primary-200 dark:bg-primary-900/30 dark:text-primary-400 dark:border-primary-800' : ''
                ]"
              >
                Terbaru
                <ChevronUp v-if="sortBy === 'created' && sortOrder === 'asc'" class="w-3.5 h-3.5" />
                <ChevronDown v-else-if="sortBy === 'created' && sortOrder === 'desc'" class="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <!-- View Mode Toggle & Bulk Actions -->
          <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-3 border-t border-slate-200/60 dark:border-white/[0.06]">
            <div class="flex items-center gap-2 flex-wrap">
              <!-- Bulk Actions -->
              <div v-if="selectedCount > 0" class="flex items-center gap-2 flex-wrap">
                <span class="text-sm font-medium text-slate-600 dark:text-slate-400">
                  {{ selectedCount }} dipilih
                </span>
                <button
                  @click="confirmBulkDelete"
                  class="btn btn-sm bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 dark:bg-rose-900/30 dark:text-rose-400 dark:border-rose-800 hover:dark:bg-rose-900/50"
                >
                  <Trash2 class="w-3.5 h-3.5 mr-1" />
                  Hapus
                </button>
                <button
                  @click="clearSelection"
                  class="btn btn-secondary btn-sm"
                >
                  <X class="w-3.5 h-3.5 mr-1" />
                  Batal
                </button>
              </div>

              <!-- Select All -->
              <label v-else class="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  :checked="allSelected"
                  @change="toggleSelectAll"
                  class="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 dark:border-white/[0.12] dark:text-primary-500"
                />
                <span class="text-sm text-slate-600 dark:text-slate-400">Pilih semua</span>
              </label>
            </div>

            <!-- View Mode -->
            <div class="flex items-center gap-1 bg-slate-100 dark:bg-surface-800 rounded-xl p-1">
              <button
                @click="viewMode = 'grid'"
                :class="[
                  'p-2 rounded-lg transition-all',
                  viewMode === 'grid' ? 'bg-white dark:bg-surface-800 shadow-sm text-primary-600 dark:text-primary-400' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                ]"
                aria-label="Grid view"
              >
                <Grid class="w-5 h-5" />
              </button>
              <button
                @click="viewMode = 'list'"
                :class="[
                  'p-2 rounded-lg transition-all',
                  viewMode === 'list' ? 'bg-white dark:bg-surface-800 shadow-sm text-primary-600 dark:text-primary-400' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                ]"
                aria-label="List view"
              >
                <List class="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      <div v-for="i in 8" :key="i" class="card animate-pulse">
        <div class="aspect-square bg-slate-100 dark:bg-surface-800" />
        <div class="p-4 space-y-3">
          <div class="h-4 bg-slate-100 dark:bg-surface-800 rounded w-3/4 animate-pulse" />
          <div class="h-3 bg-slate-100 dark:bg-surface-800 rounded w-1/2 animate-pulse" />
          <div class="h-6 bg-slate-100 dark:bg-surface-800 rounded w-1/3 animate-pulse" />
        </div>
      </div>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="card border-rose-200/60 dark:border-rose-800 bg-rose-50/50 dark:bg-rose-900/20">
      <div class="card-body flex flex-col items-center text-center">
        <div class="w-12 h-12 mb-3 rounded-full bg-rose-100 dark:bg-rose-900/30 flex items-center justify-center">
          <svg class="w-6 h-6 text-rose-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <p class="text-sm font-medium text-rose-700 dark:text-rose-300">{{ error }}</p>
        <button
          @click="fetchProducts"
          class="mt-4 btn btn-sm bg-rose-100 text-rose-700 border-rose-200 hover:bg-rose-200 dark:bg-rose-900/30 dark:text-rose-400 dark:border-rose-800 hover:dark:bg-rose-900/50"
        >
          Coba Lagi
        </button>
      </div>
    </div>

    <!-- Empty State -->
    <EmptyState
      v-else-if="filteredProducts.length === 0"
      :icon="searchQuery ? 'search' : 'product'"
      title="Belum ada produk"
      description="Mulai tambahkan produk pertama Anda"
    >
      <button
        @click="goToCreate"
        class="btn-primary"
      >
        <Plus class="w-4 h-4" />
        Tambah Produk
      </button>
    </EmptyState>

    <!-- Grid View -->
    <div
      v-else-if="viewMode === 'grid'"
      class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
    >
      <ProductCard
        v-for="product in paginatedProducts"
        :key="product.id"
        :product="product"
        :selected="selectedIds.has(product.id)"
        @select="toggleSelect"
        @view="goToDetail"
        @delete="confirmDelete"
      />
    </div>

    <!-- List View -->
    <div v-else class="card overflow-hidden">
      <div class="table-container">
        <table class="table">
          <thead>
            <tr>
              <th scope="col" class="w-12">
                <input
                  type="checkbox"
                  :checked="allSelected"
                  @change="toggleSelectAll"
                  class="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 dark:border-white/[0.12] dark:text-primary-500"
                />
              </th>
              <th scope="col">Produk</th>
              <th scope="col" class="hidden md:table-cell">Kategori</th>
              <th scope="col">Harga</th>
              <th scope="col" class="hidden sm:table-cell">Status</th>
              <th scope="col" class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100/50 dark:divide-white/[0.04]">
            <tr
              v-for="product in paginatedProducts"
              :key="product.id"
              class="hover:bg-white/60 dark:hover:bg-white/[0.02] transition-colors"
            >
              <td class="px-4 py-3">
                <input
                  type="checkbox"
                  :checked="selectedIds.has(product.id)"
                  @change="toggleSelect(product.id)"
                  class="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 dark:border-white/[0.12] dark:text-primary-500"
                />
              </td>
              <td class="px-4 py-3">
                <div class="flex items-center gap-3">
                  <div class="w-10 h-10 rounded-lg bg-slate-100 dark:bg-surface-800 overflow-hidden flex-shrink-0">
                    <img
                      v-if="product.photo_url"
                      :src="getMediaUrl(product.photo_url)"
                      :alt="product.name"
                      class="w-full h-full object-cover"
                    />
                    <div v-else class="w-full h-full flex items-center justify-center">
                      <svg class="w-5 h-5 text-slate-300 dark:text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                  </div>
                  <div class="min-w-0">
                    <p class="text-sm font-medium text-slate-900 dark:text-white truncate">{{ product.name }}</p>
                    <p class="text-xs text-slate-500 dark:text-slate-400">{{ product.type === 'preorder' ? 'Pre-order' : 'Ready Stock' }}</p>
                  </div>
                </div>
              </td>
              <td class="px-4 py-3 text-sm text-slate-600 dark:text-slate-400 hidden md:table-cell">
                {{ product.category?.name || '-' }}
              </td>
              <td class="px-4 py-3 text-sm font-medium text-slate-900 dark:text-white">
                {{ formatPrice(product.price) }}
              </td>
              <td class="px-4 py-3 hidden sm:table-cell">
                <span
                  :class="[
                    'badge',
                    product.is_active ? 'badge-success' : 'badge-neutral'
                  ]"
                >
                  {{ product.is_active ? 'Aktif' : 'Draft' }}
                </span>
              </td>
              <td class="px-4 py-3 text-right">
                <div class="flex items-center justify-end gap-1.5">
                  <button
                    @click="goToDetail(product.id)"
                    class="p-2 text-slate-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 dark:text-slate-400 dark:hover:text-primary-400 rounded-xl transition-colors"
                    aria-label="Lihat detail"
                  >
                    <Eye class="w-4 h-4" />
                  </button>
                  <button
                    @click="confirmDelete(product.id)"
                    class="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 dark:text-slate-400 dark:hover:text-rose-400 rounded-xl transition-colors"
                    aria-label="Hapus"
                  >
                    <Trash2 class="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="totalPages > 1" class="px-4 py-3 border-t border-slate-200/60 dark:border-white/[0.06] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <p class="text-xs text-slate-500 dark:text-slate-400 text-center sm:text-left">
          Menampilkan <span class="font-bold text-slate-900 dark:text-white">{{ (currentPage - 1) * itemsPerPage + 1 }}</span>–<span class="font-bold text-slate-900 dark:text-white">{{ Math.min(currentPage * itemsPerPage, filteredProducts.length) }}</span> dari <span class="font-bold text-slate-900 dark:text-white">{{ filteredProducts.length }}</span>
        </p>
        <div class="flex items-center gap-1">
          <button
            @click="currentPage--"
            :disabled="currentPage === 1"
            class="btn btn-secondary btn-sm"
            :aria-label="'Halaman sebelumnya'"
          >
            <ChevronLeft class="w-4 h-4" />
          </button>
          <template v-for="page in totalPages" :key="page">
            <button
              v-if="page === 1 || page === totalPages || (page >= currentPage - 1 && page <= currentPage + 1)"
              @click="currentPage = page"
              :class="[
                'min-w-[2rem] btn btn-sm',
                currentPage === page ? 'bg-primary-600 text-white border-primary-600' : 'btn-secondary'
              ]"
              :aria-label="'Halaman ' + page"
              :aria-current="currentPage === page ? 'page' : undefined"
            >
              {{ page }}
            </button>
            <span
              v-else-if="page === currentPage - 2 || page === currentPage + 2"
              class="px-2 text-slate-400 dark:text-slate-500"
            >
              ...
            </span>
          </template>
          <button
            @click="currentPage++"
            :disabled="currentPage === totalPages"
            class="btn btn-secondary btn-sm"
            :aria-label="'Halaman selanjutnya'"
          >
            <ChevronRight class="w-4 h-4" />
          </button>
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

    <!-- Bulk Delete Modal -->
    <ConfirmModal
      :show="showBulkDeleteModal"
      title="Hapus Produk Terpilih"
      :message="`Apakah Anda yakin ingin menghapus ${selectedCount} produk yang dipilih? Tindakan ini tidak dapat dibatalkan.`"
      confirm-text="Hapus Semua"
      variant="danger"
      @confirm="handleBulkDelete"
      @cancel="showBulkDeleteModal = false"
    />
  </div>
</template>