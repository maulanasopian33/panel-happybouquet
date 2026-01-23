<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useProduct } from '@/composables/useProduct';
import { 
    Plus, 
    Search, 
    Filter, 
    Package, 
    MoreHorizontal,
    Box,
    Gift
} from 'lucide-vue-next';

const router = useRouter();
const { products, loading, fetchProducts } = useProduct();
const searchQuery = ref('');
const activeCategory = ref('all');

onMounted(() => {
    fetchProducts();
});

const filteredProducts = computed(() => {
    let result = products.value;
    if (activeCategory.value !== 'all') {
        result = result.filter(p => p.category === activeCategory.value);
    }
    if (searchQuery.value) {
        const q = searchQuery.value.toLowerCase();
        result = result.filter(p => p.name.toLowerCase().includes(q));
    }
    return result;
});

const categories = [
    { id: 'all', label: 'All' },
    { id: 'bouquet', label: 'Bouquet' },
    { id: 'box', label: 'Flower Box' },
    { id: 'standing', label: 'Standing' },
    { id: 'custom', label: 'Custom' },
];

const getStatusColor = (status: string) => {
    switch (status) {
        case 'active': return 'bg-emerald-100 text-emerald-700';
        case 'draft': return 'bg-gray-100 text-gray-700';
        case 'archived': return 'bg-rose-100 text-rose-700';
        default: return 'bg-gray-100 text-gray-700';
    }
};
</script>

<template>
  <div class="space-y-6 pb-20">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
              <h1 class="text-2xl font-bold text-gray-900">Products</h1>
              <p class="text-sm text-gray-500">Manage finished goods/sets.</p>
          </div>
          <div class="flex gap-2">
            <button @click="router.push('/inventory')" class="inline-flex items-center px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors">
                <Box class="w-5 h-5 mr-2" />
                Raw Materials
            </button>
            <button @click="router.push('/products/create')" class="inline-flex items-center px-4 py-2 bg-rose-600 text-white rounded-xl font-medium shadow-lg shadow-rose-200 hover:bg-rose-700 transition-all active:scale-95">
                <Plus class="w-5 h-5 mr-2" />
                New Product
            </button>
          </div>
      </div>

       <!-- Search & Filter -->
       <div class="flex flex-col sm:flex-row gap-4">
           <div class="relative flex-1">
               <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
               <input 
                v-model="searchQuery" 
                type="text" 
                placeholder="Search products..." 
                class="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
               >
           </div>
           
           <div class="flex gap-2 overflow-x-auto pb-1 sm:pb-0">
               <button 
                v-for="cat in categories" 
                :key="cat.id"
                @click="activeCategory = cat.id"
                class="px-4 py-2 rounded-full text-sm font-medium border whitespace-nowrap transition-colors"
                :class="activeCategory === cat.id 
                    ? 'bg-slate-900 text-white border-slate-900' 
                    : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'"
               >
                   {{ cat.label }}
               </button>
           </div>
       </div>

       <!-- Grid -->
       <div v-if="loading" class="py-12 flex justify-center">
          <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-rose-600"></div>
       </div>

       <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
           <!-- Product Card -->
           <div v-for="product in filteredProducts" :key="product.id" class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-all group flex flex-col">
               <!-- Image -->
               <div class="aspect-[4/3] bg-gray-100 relative overflow-hidden">
                   <img :src="product.images[0] || 'https://via.placeholder.com/400'" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt="">
                   <div class="absolute top-3 right-3">
                       <span class="px-2 py-1 rounded-md text-xs font-bold uppercase tracking-wider backdrop-blur-md bg-white/80" :class="getStatusColor(product.status)">
                           {{ product.status }}
                       </span>
                   </div>
               </div>

               <!-- Content -->
               <div class="p-4 flex-1 flex flex-col">
                   <div class="flex justify-between items-start mb-2">
                       <div>
                           <p class="text-xs text-gray-400 font-medium uppercase">{{ product.category }}</p>
                           <h3 class="font-bold text-gray-900 line-clamp-1" :title="product.name">{{ product.name }}</h3>
                       </div>
                       <button class="text-gray-400 hover:text-gray-600">
                           <MoreHorizontal class="w-5 h-5" />
                       </button>
                   </div>
                   
                   <p class="text-sm text-gray-500 line-clamp-2 mb-4 flex-1">{{ product.description }}</p>

                   <div class="flex items-center justify-between pt-4 border-t border-gray-50">
                       <div>
                           <p class="text-xs text-gray-400">Price</p>
                           <p class="font-bold text-rose-600">Rp {{ product.sellingPrice.toLocaleString() }}</p>
                       </div>
                       <div class="text-right">
                           <p class="text-xs text-gray-400">Stock</p>
                           <p class="font-medium text-gray-900">{{ product.stock }}</p>
                       </div>
                   </div>
               </div>
           </div>
       </div>
       
       <!-- Empty State -->
       <div v-if="!loading && filteredProducts.length === 0" class="text-center py-12">
            <div class="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Gift class="w-8 h-8 text-gray-400" />
            </div>
            <h3 class="text-lg font-medium text-gray-900">No products found</h3>
            <p class="text-gray-500">Get started by creating your first product.</p>
       </div>
  </div>
</template>
