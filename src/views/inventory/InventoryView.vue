<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useInventory } from '@/composables/useInventory';
import { useToast } from '@/composables/useToast';
import { getMediaUrl } from '@/lib/mediaUrl';
import type { Material, MaterialCategory, MaterialInput } from '@/types/inventory';
import { 
    Plus, 
    Search, 
    Filter, 
    AlertTriangle, 
    Package, 
    Edit2, 
    Trash2,
    Flower,
    Scissors,
    Gift,
    Layers,
    Image as ImageIcon
} from 'lucide-vue-next';
import MediaPicker from '@/components/media/MediaPicker.vue';

// Setup
const { materials, loading, lowStockMaterials, fetchMaterials, addMaterial, deleteMaterial, updateMaterial } = useInventory();
const toast = useToast();
const activeCategory = ref<MaterialCategory | 'all'>('all');
const searchQuery = ref('');
const isModalOpen = ref(false);
const editingItem = ref<Material | null>(null);
const saving = ref(false);
const deletingId = ref<string | null>(null);

// Form
const form = ref<Omit<MaterialInput, 'photo'> & { photo?: string }>({
    name: '',
    category: 'flower',
    unit: 'pcs',
    pricePerUnit: 0,
    stock: 0,
    minStock: 5
});
const photoPreview = ref<string | null>(null);
const showMediaPicker = ref(false);

const handleMediaSelect = (media: any) => {
    photoPreview.value = getMediaUrl(media.path);
    form.value.photo = media.path;
    showMediaPicker.value = false;
};

onMounted(() => {
    fetchMaterials();
});

// Computed
const categories = [
    { id: 'all', label: 'All', icon: Layers },
    { id: 'flower', label: 'Flowers', icon: Flower },
    { id: 'wrapping', label: 'Wrapping', icon: Package },
    { id: 'ribbon', label: 'Ribbons', icon: Gift },
    { id: 'tool', label: 'Tools', icon: Scissors },
];

const filteredMaterials = computed(() => {
    let result = materials.value;
    
    // Filter by Category
    if (activeCategory.value !== 'all') {
        result = result.filter(m => m.category === activeCategory.value);
    }
    
    // Filter by Search
    if (searchQuery.value) {
        const q = searchQuery.value.toLowerCase();
        result = result.filter(m => m.name.toLowerCase().includes(q));
    }
    
    return result;
});

// Methods
const openAddModal = () => {
    editingItem.value = null;
    form.value = { name: '', category: 'flower', unit: 'pcs', pricePerUnit: 0, stock: 0, minStock: 5 };
    photoPreview.value = null;
    showMediaPicker.value = false;
    isModalOpen.value = true;
};

const openEditModal = (item: Material) => {
    editingItem.value = item;
    form.value = { ...item };
    photoPreview.value = item.photo ? getMediaUrl(item.photo) : null;
    isModalOpen.value = true;
};

const handleSubmit = async () => {
    saving.value = true;
    try {
        if (editingItem.value) {
            await updateMaterial(editingItem.value.id, form.value);
            toast.success(`Material ${form.value.name} updated.`);
        } else {
            await addMaterial(form.value);
            toast.success(`Material ${form.value.name} added to inventory.`);
        }
        isModalOpen.value = false;
    } catch (e: any) {
        toast.error(e.message || 'Validation error');
    } finally {
        saving.value = false;
    }
};

const handleDelete = async (id: string) => {
    if(confirm('Delete this material?')) {
        deletingId.value = id;
        try {
            await deleteMaterial(id);
            toast.info('Material removed.');
        } catch (e: any) {
            toast.error(e.message || 'Failed to delete material');
        } finally {
            deletingId.value = null;
        }
    }
};

const getCategoryColor = (cat: string) => {
    switch(cat) {
        case 'flower': return 'bg-rose-100 text-rose-700 border-rose-200';
        case 'wrapping': return 'bg-amber-100 text-amber-700 border-amber-200';
        case 'ribbon': return 'bg-pink-100 text-pink-700 border-pink-200';
        case 'tool': return 'bg-slate-100 text-slate-700 border-slate-200';
        default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
};
</script>

<template>
  <div class="space-y-6 pb-20">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
              <h1 class="text-2xl font-bold text-gray-900">Inventory</h1>
              <p class="text-sm text-gray-500">Manage raw materials and tools.</p>
          </div>
          <button @click="openAddModal" :disabled="loading" class="inline-flex items-center justify-center px-4 py-2 bg-rose-600 text-white rounded-xl font-medium shadow-lg shadow-rose-200 hover:bg-rose-700 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed">
              <Plus class="w-5 h-5 mr-2" />
              Add Material
          </button>
      </div>

      <!-- Low Stock Alert -->
      <div v-if="lowStockMaterials.length > 0" class="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
          <AlertTriangle class="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
              <h3 class="text-sm font-bold text-amber-800">Low Stock Alert</h3>
              <p class="text-xs text-amber-700 mt-1">
                  {{ lowStockMaterials.length }} items are running low ({{ lowStockMaterials.map(m => m.name).join(', ') }}).
              </p>
          </div>
      </div>

      <!-- Category Tabs (Scrollable) -->
      <div class="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
          <div class="flex space-x-2">
              <button 
                v-for="cat in categories" 
                :key="cat.id"
                @click="activeCategory = cat.id as any"
                class="flex items-center px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors border"
                :class="activeCategory === cat.id 
                    ? 'bg-slate-900 text-white border-slate-900 shadow-md' 
                    : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'"
               >
                  <component :is="cat.icon" class="w-4 h-4 mr-2" />
                  {{ cat.label }}
               </button>
          </div>
      </div>

      <!-- Search Bar -->
      <div class="relative">
           <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
           <input 
            v-model="searchQuery" 
            type="text" 
            placeholder="Search materials..." 
            class="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
           >
      </div>

      <!-- Items Grid -->
      <div v-if="loading" class="py-12 flex justify-center">
          <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-rose-600"></div>
      </div>

      <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div v-for="item in filteredMaterials" :key="item.id" class="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all group overflow-hidden">
              <!-- Material Image Header -->
              <div class="h-40 w-full bg-slate-50 relative group-hover:bg-slate-100 transition-colors border-b border-gray-100 flex items-center justify-center">
                  <img v-if="item.photo" :src="getMediaUrl(item.photo)" :alt="item.name" class="w-full h-full object-cover" />
                  <div v-else class="flex flex-col items-center justify-center text-gray-400">
                      <ImageIcon class="w-10 h-10 mb-2 opacity-50" />
                      <span class="text-xs font-medium">No Image</span>
                  </div>
                  
                  <!-- Hover Actions overlay -->
                  <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <button @click="openEditModal(item)" class="p-2 bg-white text-gray-700 hover:text-blue-600 rounded-lg shadow-sm transition-colors" title="Edit">
                          <Edit2 class="w-4 h-4" />
                      </button>
                      <button @click="handleDelete(item.id)" :disabled="deletingId === item.id" class="p-2 bg-white text-gray-700 hover:text-red-600 rounded-lg shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center" title="Delete">
                          <div v-if="deletingId === item.id" class="animate-spin w-4 h-4 border-2 border-red-500 border-t-transparent rounded-full"></div>
                          <Trash2 v-else class="w-4 h-4" />
                      </button>
                  </div>
                  
                  <!-- Category Badge -->
                  <span class="absolute top-3 left-3 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border bg-white shadow-sm" :class="getCategoryColor(item.category)">
                      {{ item.category }}
                  </span>
              </div>
              
              <div class="p-4">
                  <h3 class="font-bold text-gray-900 mb-1 truncate" :title="item.name">{{ item.name }}</h3>
              
              <div class="flex items-end justify-between mt-4">
                  <div>
                      <p class="text-xs text-gray-500 uppercase font-medium">Stock</p>
                      <p class="text-lg font-bold" :class="item.stock <= item.minStock ? 'text-red-600' : 'text-gray-900'">
                          {{ item.stock }} <span class="text-xs font-normal text-gray-500">{{ item.unit }}</span>
                      </p>
                  </div>
                  <div class="text-right">
                       <p class="text-xs text-gray-500 uppercase font-medium">Cost</p>
                      <p class="text-sm font-semibold text-gray-900">
                          Rp {{ item.pricePerUnit.toLocaleString() }} <span class="text-gray-400 font-normal">/ {{ item.unit }}</span>
                      </p>
                  </div>
              </div>
          </div>
      </div>
  </div>

      <!-- Add/Edit Modal (Simple Inline for now, typically separate component) -->
      <!-- Ideally refactor to src/components/inventory/MaterialModal.vue later -->
      <div v-if="isModalOpen" class="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div class="absolute inset-0 bg-black/50 backdrop-blur-sm" @click="isModalOpen = false"></div>
          <div class="bg-white rounded-2xl shadow-xl w-full max-w-md relative z-10 overflow-hidden animate-slide-up">
              <div class="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                  <h2 class="text-lg font-bold text-gray-900">{{ editingItem ? 'Edit Material' : 'New Material' }}</h2>
                  <button @click="isModalOpen = false" class="text-gray-400 hover:text-gray-600">✕</button>
              </div>
              <form @submit.prevent="handleSubmit" class="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
                  
                  <!-- Photo Upload Field -->
                  <div class="flex flex-col items-center mb-6">
                      <div 
                          @click="showMediaPicker = true"
                          class="relative group cursor-pointer w-32 h-32 rounded-xl border-2 border-dashed border-gray-300 hover:border-rose-500 overflow-hidden bg-gray-50 flex items-center justify-center transition-colors"
                      >
                          <img v-if="photoPreview" :src="photoPreview" class="w-full h-full object-cover" />
                          <div v-else class="flex flex-col items-center justify-center text-gray-400">
                              <ImageIcon class="w-6 h-6 mb-2" />
                              <span class="text-xs font-medium">Pilih Foto</span>
                          </div>
                          <div v-if="photoPreview" class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                              <span class="text-white text-xs font-bold">Ganti</span>
                          </div>
                      </div>
                      <p class="text-[10px] text-gray-400 mt-2">Pilih dari Media Library</p>
                  </div>

                  <div>
                      <label class="block text-sm font-medium text-gray-700 mb-1">Name</label>
                      <input v-model="form.name" required type="text" class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none transition-colors">
                  </div>
                  
                  <div class="grid grid-cols-2 gap-4">
                      <div>
                          <label class="block text-sm font-medium text-gray-700 mb-1">Category</label>
                          <select v-model="form.category" class="w-full px-3 py-2 border rounded-lg bg-white focus:border-rose-500 outline-none">
                              <option value="flower">Flower</option>
                              <option value="wrapping">Wrapping</option>
                              <option value="ribbon">Ribbon</option>
                              <option value="accessory">Accessory</option>
                              <option value="tool">Tool</option>
                          </select>
                      </div>
                      <div>
                          <label class="block text-sm font-medium text-gray-700 mb-1">Unit</label>
                          <input v-model="form.unit" required type="text" placeholder="pcs, stem..." class="w-full px-3 py-2 border rounded-lg focus:border-rose-500 outline-none">
                      </div>
                  </div>

                  <div class="grid grid-cols-2 gap-4">
                      <div>
                          <label class="block text-sm font-medium text-gray-700 mb-1">Cost (Rp)</label>
                          <input v-model.number="form.pricePerUnit" required type="number" min="0" class="w-full px-3 py-2 border rounded-lg focus:border-rose-500 outline-none">
                      </div>
                      <div>
                           <label class="block text-sm font-medium text-gray-700 mb-1">Current Stock</label>
                          <input v-model.number="form.stock" required type="number" min="0" class="w-full px-3 py-2 border rounded-lg focus:border-rose-500 outline-none">
                      </div>
                  </div>
                  
                  <div>
                       <label class="block text-sm font-medium text-gray-700 mb-1">Minimum Stock Alert</label>
                      <input v-model.number="form.minStock" type="number" min="0" class="w-full px-3 py-2 border rounded-lg focus:border-rose-500 outline-none">
                  </div>

                  <div class="pt-4 flex gap-3">
                      <button type="button" @click="isModalOpen = false" class="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 font-medium rounded-xl hover:bg-gray-50">Cancel</button>
                      <button type="submit" :disabled="saving" class="flex-1 px-4 py-2.5 bg-rose-600 text-white font-medium rounded-xl hover:bg-rose-700 shadow-lg shadow-rose-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">
                          <div v-if="saving" class="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                          {{ saving ? 'Saving...' : (editingItem ? 'Save Changes' : 'Add Item') }}
                      </button>
                  </div>
              </form>
          </div>
      </div>

      <MediaPicker
          :show="showMediaPicker"
          @select="handleMediaSelect"
          @close="showMediaPicker = false"
      />
  </div>
</template>
