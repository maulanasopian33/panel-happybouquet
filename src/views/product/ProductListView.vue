<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useProduct } from '@/composables/useProduct';
import { useCategory } from '@/composables/useCategory';
import { 
    Plus, 
    Search, 
    Box,
    Gift,
    LayoutGrid,
    List,
    ChevronLeft,
    ChevronRight,
    Filter,
    Edit2,
    Trash2,
    Clock,
    CheckCircle2,
    ShoppingBag
} from 'lucide-vue-next';

const router = useRouter();
const { products, loading, fetchProducts, deleteProduct } = useProduct();
const { categories: fetchedCategories, fetchCategories } = useCategory();

const searchQuery = ref('');
const activeCategory = ref('all');
const activeStatus = ref('all');
const activeType = ref('all');
const viewMode = ref<'grid' | 'list'>('grid');

// Pagination
const currentPage = ref(1);
const itemsPerPage = ref(12);

onMounted(() => {
    fetchProducts();
    fetchCategories();
});

const filteredProducts = computed(() => {
    let result = products.value;
    if (activeCategory.value !== 'all') {
        result = result.filter(p => {
            const catString = typeof p.category === 'object' ? (p.category?.NAME || p.category?.name || '') : String(p.category || '');
            return catString.toLowerCase() === activeCategory.value.toLowerCase();
        });
    }
    if (activeStatus.value !== 'all') {
        result = result.filter(p => {
            if (activeStatus.value === 'active') return p.is_active !== false && (p.status !== 'draft' && p.status !== 'archived');
            return p.status === activeStatus.value || (activeStatus.value === 'draft' && p.is_active === false);
        });
    }
    if (activeType.value !== 'all') {
        result = result.filter(p => (p.type || 'ready') === activeType.value);
    }
    if (searchQuery.value) {
        const q = searchQuery.value.toLowerCase();
        result = result.filter(p => p.name.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q));
    }
    return result;
});

const totalPages = computed(() => Math.ceil(filteredProducts.value.length / itemsPerPage.value));

const paginatedProducts = computed(() => {
    const start = (currentPage.value - 1) * itemsPerPage.value;
    const end = start + itemsPerPage.value;
    return filteredProducts.value.slice(start, end);
});

watch([searchQuery, activeCategory, activeStatus, activeType], () => {
    currentPage.value = 1;
});

const categoriesList = computed(() => {
    return [
        { id: 'all', label: 'Semua' },
        ...fetchedCategories.value.map(c => ({ 
            id: (c as any).NAME || c.name, 
            label: (c as any).NAME || c.name 
        }))
    ];
});

const confirmDelete = async (id: string | number) => {
    if (confirm('Hapus produk ini? Tindakan tidak dapat dibatalkan.')) {
        await deleteProduct(id);
    }
};

const getCategoryName = (p: any) => {
    if (!p.category) return null;
    return typeof p.category === 'object' ? (p.category?.NAME || p.category?.name) : p.category;
};

const getProductStatus = (p: any) => {
    if (p.is_active === false || p.status === 'draft') return 'draft';
    if (p.status === 'archived') return 'archived';
    return 'active';
};
</script>

<template>
  <div class="space-y-6 pb-20 animate-fade-in">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
              <h1 class="text-3xl font-heading font-bold text-slate-900 tracking-tight">Produk</h1>
              <p class="text-sm font-medium text-slate-500 mt-1">Kelola katalog produk dan buket bunga Anda.</p>
          </div>
          <div class="flex gap-3">
            <button @click="router.push('/inventory')" class="inline-flex items-center px-4 py-2.5 bg-white/80 border border-slate-200/60 text-slate-700 rounded-xl font-bold hover:bg-white hover:shadow-soft transition-all focus:outline-none active:scale-95 text-sm">
                <Box class="w-4 h-4 mr-2 text-slate-500" />
                Bahan Baku
            </button>
            <button @click="router.push('/products/create')" class="inline-flex items-center px-5 py-2.5 bg-gradient-to-r from-rose-500 to-rose-600 text-white rounded-xl font-bold hover:shadow-lg hover:shadow-rose-500/25 transition-all focus:outline-none active:scale-95 border border-rose-400/30 text-sm">
                <Plus class="w-5 h-5 mr-2" />
                Produk Baru
            </button>
          </div>
      </div>

      <!-- Search & Filter Bar -->
      <div class="glass p-4 rounded-2xl flex flex-col gap-4">
          <!-- Row 1: Search + Status + Type + View -->
          <div class="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
              <div class="relative flex-1">
                  <Search class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input 
                    v-model="searchQuery" 
                    type="text" 
                    placeholder="Cari nama atau deskripsi..." 
                    class="w-full pl-11 pr-4 py-2.5 bg-white/50 border border-slate-200/60 text-slate-900 placeholder-slate-400 rounded-xl focus:outline-none focus:ring-4 focus:ring-rose-500/10 focus:border-rose-300 transition-all font-medium text-sm"
                  >
              </div>
              
              <div class="flex items-center gap-2 flex-wrap">
                  <!-- Status Filter -->
                  <div class="relative">
                      <Filter class="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                      <select v-model="activeStatus" class="bg-white/50 border border-slate-200/60 text-slate-700 font-bold rounded-xl pl-8 pr-8 py-2.5 focus:outline-none focus:ring-4 focus:ring-rose-500/10 focus:border-rose-300 transition-all appearance-none cursor-pointer text-sm">
                          <option value="all">Semua Status</option>
                          <option value="active">Aktif</option>
                          <option value="draft">Draft</option>
                      </select>
                  </div>

                  <!-- Type Filter -->
                  <select v-model="activeType" class="bg-white/50 border border-slate-200/60 text-slate-700 font-bold rounded-xl px-3 py-2.5 focus:outline-none focus:ring-4 focus:ring-rose-500/10 focus:border-rose-300 transition-all appearance-none cursor-pointer text-sm">
                      <option value="all">Semua Tipe</option>
                      <option value="ready">Ready Stock</option>
                      <option value="preorder">Pre-Order</option>
                  </select>
                  
                  <!-- View Toggle -->
                  <div class="flex items-center bg-white/50 border border-slate-200/60 p-1 rounded-xl hidden lg:flex shrink-0">
                      <button @click="viewMode = 'grid'" :class="viewMode === 'grid' ? 'bg-white shadow-sm text-rose-600' : 'text-slate-400 hover:text-slate-600'" class="p-1.5 rounded-lg transition-all focus:outline-none" title="Grid View">
                          <LayoutGrid class="w-4 h-4" />
                      </button>
                      <button @click="viewMode = 'list'" :class="viewMode === 'list' ? 'bg-white shadow-sm text-rose-600' : 'text-slate-400 hover:text-slate-600'" class="p-1.5 rounded-lg transition-all focus:outline-none" title="List View">
                          <List class="w-4 h-4" />
                      </button>
                  </div>
              </div>
          </div>
          
          <!-- Row 2: Category Tabs -->
          <div class="flex gap-2 w-full overflow-x-auto pb-1 sm:pb-0 scrollbar-hide">
              <button 
                v-for="cat in categoriesList" 
                :key="cat.id"
                @click="activeCategory = cat.id"
                class="px-4 py-2 rounded-xl text-xs font-bold border whitespace-nowrap transition-all focus:outline-none"
                :class="activeCategory === cat.id 
                    ? 'bg-gradient-to-r from-slate-800 to-slate-900 text-white border-transparent shadow-md' 
                    : 'bg-white/50 text-slate-600 border-slate-200/60 hover:bg-white hover:shadow-soft'"
              >
                  {{ cat.label }}
              </button>
          </div>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="py-24 flex flex-col justify-center items-center">
         <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-rose-500 mb-4"></div>
         <p class="text-slate-500 font-medium animate-pulse">Memuat katalog...</p>
      </div>

      <!-- Results count -->
      <div v-else-if="filteredProducts.length > 0" class="flex items-center justify-between">
          <p class="text-sm text-slate-500 font-medium">
              Menampilkan <strong class="text-slate-800">{{ paginatedProducts.length }}</strong> dari <strong class="text-slate-800">{{ filteredProducts.length }}</strong> produk
          </p>
      </div>

      <!-- Grid View -->
      <div v-if="!loading && viewMode === 'grid'" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-5">
          <div 
            v-for="product in paginatedProducts" 
            :key="product.id" 
            class="glass rounded-2xl border border-white/40 overflow-hidden hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-200/60 transition-all duration-300 group cursor-pointer flex flex-col"
            @click="router.push(`/products/${product.id}`)"
          >
              <!-- Image -->
              <div class="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-slate-100 to-slate-200">
                  <img 
                    :src="product.photo_url || 'https://via.placeholder.com/400x300?text=No+Image'" 
                    class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                    :alt="product.name"
                  >
                  <div class="absolute inset-0 bg-gradient-to-t from-slate-900/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  
                  <!-- Badges (top row) -->
                  <div class="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-1.5 pointer-events-none">
                      <!-- Type Badge -->
                      <span
                        class="px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider backdrop-blur-md border flex items-center gap-1"
                        :class="(product.type || 'ready') === 'preorder'
                          ? 'bg-amber-500/90 text-white border-amber-400/50'
                          : 'bg-emerald-500/90 text-white border-emerald-400/50'"
                      >
                          <Clock v-if="(product.type || 'ready') === 'preorder'" class="w-2.5 h-2.5" />
                          <CheckCircle2 v-else class="w-2.5 h-2.5" />
                          {{ (product.type || 'ready') === 'preorder' ? 'Pre-order' : 'Ready' }}
                      </span>
                      <!-- Status Badge -->
                      <span class="px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider backdrop-blur-md border"
                            :class="getProductStatus(product) === 'active' ? 'bg-white/90 text-slate-700 border-white/50' :
                                    getProductStatus(product) === 'draft' ? 'bg-slate-800/90 text-white border-slate-700/50' :
                                    'bg-rose-500/90 text-white border-rose-400/50'"
                      >
                          {{ getProductStatus(product) }}
                      </span>
                  </div>

                  <!-- Action Overlay (hover) -->
                  <div class="absolute inset-x-0 bottom-0 pb-3 px-3 opacity-0 group-hover:opacity-100 transition-all duration-300 flex gap-2 justify-end">
                      <button 
                        @click.stop="router.push(`/products/${product.id}`)" 
                        class="p-1.5 bg-white/90 backdrop-blur-md rounded-lg text-blue-600 hover:bg-blue-600 hover:text-white transition-all shadow-sm"
                        title="Edit"
                      >
                          <Edit2 class="w-3.5 h-3.5" />
                      </button>
                      <button 
                        @click.stop="confirmDelete(product.id)" 
                        class="p-1.5 bg-white/90 backdrop-blur-md rounded-lg text-rose-600 hover:bg-rose-600 hover:text-white transition-all shadow-sm"
                        title="Hapus"
                      >
                          <Trash2 class="w-3.5 h-3.5" />
                      </button>
                  </div>
              </div>

              <!-- Content -->
              <div class="p-4 flex-1 flex flex-col bg-white/40">
                  <!-- Category -->
                  <p v-if="getCategoryName(product)" class="text-[10px] text-rose-500 font-black uppercase tracking-widest mb-1 line-clamp-1">
                      {{ getCategoryName(product) }}
                  </p>
                  <!-- Name -->
                  <h3 class="font-heading font-bold text-slate-900 line-clamp-1 group-hover:text-rose-600 transition-colors text-base mb-1">
                      {{ product.name }}
                  </h3>
                  <!-- Description -->
                  <p class="text-xs text-slate-500 line-clamp-2 font-medium leading-relaxed mb-3">
                      {{ product.description || 'Tidak ada deskripsi.' }}
                  </p>

                  <!-- Order Channels chips -->
                  <div v-if="product.orderChannels && product.orderChannels.length > 0" class="flex flex-wrap gap-1 mb-3">
                      <span 
                        v-for="ch in product.orderChannels.slice(0, 3)" 
                        :key="ch.id"
                        class="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded-md text-[10px] font-bold text-slate-600"
                      >
                          <span v-if="ch.icon_url" class="text-[10px]">{{ ch.icon_url }}</span>
                          {{ ch.name }}
                      </span>
                      <span v-if="product.orderChannels.length > 3" class="px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded-md text-[10px] font-bold text-slate-500">
                          +{{ product.orderChannels.length - 3 }}
                      </span>
                  </div>
                  <div v-else class="flex items-center gap-1 mb-3">
                      <ShoppingBag class="w-3 h-3 text-slate-300" />
                      <span class="text-[10px] text-slate-400 font-medium">Belum ada platform</span>
                  </div>

                  <!-- Price + Preorder info -->
                  <div class="mt-auto pt-3 border-t border-slate-200/50 flex items-center justify-between">
                      <div>
                          <p class="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Harga</p>
                          <p class="font-bold text-slate-900 text-base">Rp {{ parseInt(String(product.price || 0)).toLocaleString('id-ID') }}</p>
                      </div>
                      <div v-if="(product.type || 'ready') === 'preorder' && product.preorder_duration" class="text-right">
                          <p class="text-[10px] text-amber-600 font-black uppercase tracking-widest">Estimasi</p>
                          <p class="text-sm font-bold text-amber-700">~{{ product.preorder_duration }} hari</p>
                      </div>
                      <div v-else class="text-right">
                          <p class="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Stok</p>
                          <div class="inline-flex items-center gap-1">
                              <div class="w-1.5 h-1.5 rounded-full" :class="(product.stock || 0) > 10 ? 'bg-emerald-500' : (product.stock || 0) > 0 ? 'bg-amber-500' : 'bg-rose-500'"></div>
                              <p class="font-bold text-slate-700 text-base">{{ product.stock || 0 }}</p>
                          </div>
                      </div>
                  </div>
              </div>
          </div>
      </div>

      <!-- List View -->
      <div v-if="!loading && viewMode === 'list'" class="flex flex-col gap-3">
          <div 
            v-for="product in paginatedProducts" 
            :key="product.id"
            class="glass rounded-2xl border border-white/40 overflow-hidden hover:shadow-md transition-all duration-300 group flex items-center h-24 cursor-pointer"
            @click="router.push(`/products/${product.id}`)"
          >
              <!-- Thumbnail -->
              <div class="w-24 h-24 shrink-0 border-r border-slate-200/50 relative overflow-hidden">
                  <img :src="product.photo_url || 'https://via.placeholder.com/100'" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500">
                  <!-- Type indicator strip -->
                  <div class="absolute bottom-0 inset-x-0 h-1" 
                       :class="(product.type || 'ready') === 'preorder' ? 'bg-amber-400' : 'bg-emerald-400'">
                  </div>
              </div>
              <!-- Main Info -->
              <div class="flex-1 flex items-center px-4 gap-4 min-w-0">
                  <div class="flex-1 min-w-0">
                      <div class="flex items-center gap-2 mb-0.5">
                          <span class="text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md"
                                :class="(product.type || 'ready') === 'preorder' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'"
                          >{{ (product.type || 'ready') === 'preorder' ? 'Pre-order' : 'Ready' }}</span>
                          <span class="text-[10px] text-rose-500 font-black uppercase">{{ getCategoryName(product) }}</span>
                      </div>
                      <h3 class="font-heading font-bold text-slate-900 line-clamp-1 group-hover:text-rose-600 transition-colors">{{ product.name }}</h3>
                      <!-- Channel chips -->
                      <div v-if="product.orderChannels && product.orderChannels.length" class="flex items-center gap-1 mt-1">
                          <span v-for="ch in product.orderChannels.slice(0, 2)" :key="ch.id" class="text-[10px] text-slate-500 font-medium">{{ ch.icon_url || '' }} {{ ch.name }}</span>
                          <span v-if="product.orderChannels.length > 2" class="text-[10px] text-slate-400">+{{ product.orderChannels.length - 2 }}</span>
                      </div>
                  </div>
                  <!-- Status -->
                  <div class="hidden md:block shrink-0 w-20 text-center">
                      <span class="px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border"
                            :class="getProductStatus(product) === 'active' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' :
                                    getProductStatus(product) === 'draft' ? 'bg-slate-100 text-slate-700 border-slate-200' :
                                    'bg-rose-100 text-rose-700 border-rose-200'"
                      >{{ getProductStatus(product) }}</span>
                  </div>
                  <!-- Price -->
                  <div class="shrink-0 text-right w-28">
                      <p class="text-[10px] text-slate-400 font-bold uppercase">Harga</p>
                      <p class="font-bold text-slate-900">Rp {{ parseInt(String(product.price || 0)).toLocaleString('id-ID') }}</p>
                  </div>
                  <!-- Actions -->
                  <div class="shrink-0 hidden sm:flex gap-2 pl-4 border-l border-slate-200/50">
                      <button @click.stop="router.push(`/products/${product.id}`)" class="p-2 rounded-xl text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors">
                          <Edit2 class="w-4 h-4" />
                      </button>
                      <button @click.stop="confirmDelete(product.id)" class="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors">
                          <Trash2 class="w-4 h-4" />
                      </button>
                  </div>
              </div>
          </div>
      </div>
      
      <!-- Pagination Controls -->
      <div v-if="totalPages > 1 && !loading" class="flex items-center justify-between pt-4 border-t border-slate-200/50 mt-2">
          <div class="hidden sm:block">
              <p class="text-sm text-slate-500 font-medium">
                  Halaman <span class="font-bold text-slate-900">{{ currentPage }}</span> dari <span class="font-bold text-slate-900">{{ totalPages }}</span>
              </p>
          </div>
          
          <div class="flex items-center bg-white/60 backdrop-blur-md border border-slate-200/60 rounded-xl p-1 shadow-sm mx-auto sm:mx-0 gap-1">
              <button 
                  @click="currentPage > 1 && currentPage--" 
                  :disabled="currentPage === 1"
                  class="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg disabled:opacity-40 disabled:hover:text-slate-500 disabled:hover:bg-transparent transition-colors"
              >
                  <ChevronLeft class="w-4 h-4" />
              </button>
              
              <div class="flex items-center px-1 space-x-1">
                  <template v-for="page in totalPages" :key="page">
                      <button 
                          v-if="page === 1 || page === totalPages || (page >= currentPage - 1 && page <= currentPage + 1)"
                          @click="currentPage = page"
                          class="w-8 h-8 rounded-lg text-sm font-bold flex items-center justify-center transition-all"
                          :class="currentPage === page ? 'bg-gradient-to-br from-rose-500 to-rose-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'"
                      >
                          {{ page }}
                      </button>
                      <span v-else-if="page === currentPage - 2 || page === currentPage + 2" class="w-7 flex justify-center text-slate-400 text-xs">…</span>
                  </template>
              </div>

              <button 
                  @click="currentPage < totalPages && currentPage++" 
                  :disabled="currentPage === totalPages"
                  class="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg disabled:opacity-40 disabled:hover:text-slate-500 disabled:hover:bg-transparent transition-colors"
              >
                  <ChevronRight class="w-4 h-4" />
              </button>
          </div>
      </div>
      
      <!-- Empty State -->
      <div v-if="!loading && filteredProducts.length === 0" class="text-center py-20 glass rounded-3xl border border-dashed border-slate-300">
           <div class="w-20 h-20 bg-gradient-to-br from-rose-50 to-pink-50 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-sm border border-rose-100/50">
               <Gift class="w-10 h-10 text-rose-300" />
           </div>
           <h3 class="text-xl font-heading font-bold text-slate-900">Tidak ada produk</h3>
           <p class="text-slate-500 mt-2 font-medium text-sm">Tambah produk baru atau sesuaikan filter Anda.</p>
           <button @click="router.push('/products/create')" class="mt-6 inline-flex items-center px-6 py-3 border border-rose-400/30 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-rose-500 to-rose-600 hover:shadow-lg transition-all active:scale-95">
               <Plus class="w-5 h-5 mr-2" />
               Tambah Produk
           </button>
      </div>
  </div>
</template>

<style scoped>
.animate-fade-in { animation: fadeIn 0.3s ease-out; }
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}
.scrollbar-hide::-webkit-scrollbar { display: none; }
.scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
</style>
