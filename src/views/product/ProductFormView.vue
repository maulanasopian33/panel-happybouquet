<script setup lang="ts">
import { ref, computed, onMounted, reactive } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useInventory } from '@/composables/useInventory';
import { useProduct } from '@/composables/useProduct';
import { usePromo } from '@/composables/usePromo';
import { useCategory } from '@/composables/useCategory';
import { useOrderChannel } from '@/composables/useOrderChannel';
import type { ProductInput } from '@/types/product';
import { 
    ArrowLeft, 
    ArrowRight, 
    Check, 
    Trash2, 
    Info,
    Layers,
    DollarSign,
    Image as ImageIcon,
    Tag,
    Save
} from 'lucide-vue-next';

// Setup
const router = useRouter();
const route = useRoute();
const { materials, fetchMaterials } = useInventory();
const { products, fetchProducts, addProduct, updateProduct, loading: productLoading } = useProduct();
const { activePromos, fetchPromos } = usePromo();
const { categories, fetchCategories } = useCategory();
const { channels, fetchChannels } = useOrderChannel();

// Form State
const currentStep = ref(1);
const isEditing = ref(false);
const editingId = ref('');

const form = reactive<ProductInput>({
    name: '',
    description: '',
    category: 'bouquet',
    categoryId: undefined,
    images: [],
    baseCost: 0,
    laborCost: 0,
    sellingPrice: 0,
    stock: 0,
    status: 'active',
    recipe: [],
    type: 'ready',
    preorder_duration: undefined,
    channelEntries: [],
});

// Recipe Builder State
const selectedMaterialId = ref('');
const materialQty = ref(1);

// Simulator State
const selectedPromoId = ref('');

onMounted(async () => {
    await Promise.all([
        fetchMaterials(),
        fetchProducts(),
        fetchPromos(),
        fetchCategories(),
        fetchChannels(),
    ]);

    const editId = route.query.edit as string;
    if (editId) {
        const productToEdit = products.value.find(p => p.id === editId);
        if (productToEdit) {
            isEditing.value = true;
            editingId.value = editId;
            form.name = productToEdit.name;
            form.description = productToEdit.description;
            form.category = productToEdit.category || 'bouquet';
            form.categoryId = productToEdit.categoryId;
            form.images = productToEdit.photo_url ? [productToEdit.photo_url] : [];
            form.baseCost = productToEdit.baseCost || 0;
            form.laborCost = productToEdit.laborCost || 0;
            form.sellingPrice = Number(productToEdit.price) || 0;
            form.stock = productToEdit.stock || 0;
            form.status = productToEdit.is_active ? 'active' : 'draft';
            form.type = productToEdit.type || 'ready';
            form.preorder_duration = productToEdit.preorder_duration;
            form.recipe = productToEdit.recipe ? productToEdit.recipe.map((r: any) => ({ ...r })) : [];
            form.channelEntries = (productToEdit.orderChannels || []).map((c: any) => ({ channel_id: c.id }));
        }
    }
});

// Computed
const steps = [
    { id: 1, title: 'Basic Info', icon: Info },
    { id: 2, title: 'Recipe', icon: Layers },
    { id: 3, title: 'Pricing & Sim', icon: DollarSign },
];

// Calculate Dynamic Base Cost from Recipe
const calculatedBaseCost = computed(() => {
    return (form.recipe || []).reduce((total, item) => {
        const mat = materials.value.find(m => m.id === item.materialId);
        return total + (mat ? mat.pricePerUnit * item.quantity : 0);
    }, 0);
});

const totalHPP = computed(() => {
    return calculatedBaseCost.value + (form.laborCost || 0);
});

const profitMargin = computed(() => {
    if (form.sellingPrice <= 0) return 0;
    return ((form.sellingPrice - totalHPP.value) / form.sellingPrice) * 100;
});

// Simulator Computed
const selectedPromo = computed(() => activePromos.value.find(p => p.id === selectedPromoId.value));

const discountAmount = computed(() => {
    if (!selectedPromo.value) return 0;
    
    // Check min order
    if (selectedPromo.value.minOrderAmount && form.sellingPrice < selectedPromo.value.minOrderAmount) {
        return 0;
    }

    if (selectedPromo.value.type === 'percentage') {
        return (form.sellingPrice * selectedPromo.value.value) / 100;
    } else {
        return selectedPromo.value.value;
    }
});

const netPrice = computed(() => Math.max(0, form.sellingPrice - discountAmount.value));
const netProfit = computed(() => netPrice.value - totalHPP.value);
const netMargin = computed(() => {
    if (netPrice.value <= 0) return 0;
    return (netProfit.value / netPrice.value) * 100;
});


// Methods
const nextStep = () => currentStep.value++;
const prevStep = () => currentStep.value--;

const addMaterialToRecipe = () => {
    if (!selectedMaterialId.value || materialQty.value <= 0) return;
    
    // Check if already exists
    const existing = (form.recipe || []).find(r => r.materialId === selectedMaterialId.value);
    if (existing) {
        existing.quantity += materialQty.value;
    } else {
        if (!form.recipe) form.recipe = [];
        form.recipe.push({
            materialId: selectedMaterialId.value,
            quantity: materialQty.value
        });
    }
    
    // Reset
    selectedMaterialId.value = '';
    materialQty.value = 1;
};

const removeMaterialFromRecipe = (index: number) => {
    form.recipe?.splice(index, 1);
};

const getMaterialName = (id: string) => {
    return materials.value.find(m => m.id === id)?.name || 'Unknown';
};

const getMaterialCost = (id: string, qty: number) => {
    const mat = materials.value.find(m => m.id === id);
    return mat ? mat.pricePerUnit * qty : 0;
};

const handleImageUpload = (event: Event) => {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
        const file = input.files[0];
        form.photo = file;
        
        // Preview image
        const reader = new FileReader();
        reader.onload = (e) => {
            if (e.target?.result) {
                form.images = [e.target.result as string];
            }
        };
        reader.readAsDataURL(file);
    }
};

const submitProduct = async () => {
    // Sync calculated basePrice before save
    form.baseCost = calculatedBaseCost.value;
    
    // Add dummy image if empty
    if (!form.images || form.images.length === 0) {
        form.images = ['https://images.unsplash.com/photo-1591886960571-74d43a9d4166?w=800&auto=format&fit=crop'];
    }

    if (isEditing.value) {
        await updateProduct(editingId.value, form);
    } else {
        await addProduct(form);
    }
    
    router.push('/products');
};
</script>

<template>
  <div class="max-w-3xl mx-auto pb-20 animate-fade-in">
      <!-- Header -->
      <div class="flex items-center mb-8">
          <button @click="router.back()" class="mr-4 p-2.5 bg-white/50 hover:bg-white rounded-xl transition-all shadow-sm border border-slate-200/60 group">
              <ArrowLeft class="w-5 h-5 text-slate-500 group-hover:text-rose-500 transition-colors" />
          </button>
          <h1 class="text-3xl font-heading font-bold text-slate-900 tracking-tight">
              {{ isEditing ? 'Edit Product' : 'Create New Product' }}
          </h1>
      </div>

      <!-- Stepper -->
      <div class="mb-10">
          <div class="flex items-center justify-between relative">
              <div class="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-slate-200/60 z-0 rounded-full"></div>
              <div 
                v-for="step in steps" 
                :key="step.id" 
                class="relative z-10 flex flex-col items-center px-4 bg-transparent"
              >
                  <div 
                    class="w-12 h-12 rounded-2xl flex items-center justify-center border-2 transition-all duration-400"
                    :class="currentStep >= step.id 
                        ? 'bg-linear-to-br from-rose-500 to-rose-600 border-transparent text-white shadow-glow-rose' 
                        : 'bg-white/80 backdrop-blur-md border-slate-200 text-slate-400 shadow-sm'"
                  >
                      <component :is="step.icon" class="w-5 h-5" />
                  </div>
                  <span 
                    class="text-[10px] font-black uppercase tracking-widest mt-3 transition-colors text-center bg-slate-50/80 px-2 py-0.5 rounded-lg"
                    :class="currentStep >= step.id ? 'text-rose-600' : 'text-slate-400'"
                  >
                      {{ step.title }}
                  </span>
              </div>
          </div>
      </div>

      <!-- Form Content -->
      <div class="glass rounded-3xl overflow-hidden min-h-[400px] flex flex-col border border-white/60 shadow-soft">
          
          <!-- Step 1: Info -->
          <div v-if="currentStep === 1" class="p-8 space-y-6 animate-fade-in flex-1 bg-white/20">
              <h2 class="text-xl font-heading font-bold text-slate-900 mb-2">Product Details</h2>
              
              <div>
                  <label class="block text-sm font-bold text-slate-700 mb-1.5">Product Name</label>
                  <input v-model="form.name" type="text" placeholder="e.g. Red Rose Bouquet" class="w-full px-4 py-3 border border-slate-200/60 bg-white/60 rounded-xl focus:ring-4 focus:ring-rose-500/10 focus:border-rose-400 outline-none transition-all font-medium text-slate-900 placeholder-slate-400">
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                      <label class="block text-sm font-bold text-slate-700 mb-1.5">Category</label>
                      <select v-model="form.categoryId" class="w-full px-4 py-3 border border-slate-200/60 rounded-xl bg-white/60 focus:ring-4 focus:ring-rose-500/10 focus:border-rose-400 outline-none transition-all font-medium text-slate-900">
                          <option :value="undefined" disabled>Select category...</option>
                          <option v-for="cat in categories" :key="cat.id" :value="cat.id">
                              {{ cat.name }}
                          </option>
                      </select>
                  </div>
                  <div>
                      <label class="block text-sm font-bold text-slate-700 mb-1.5">Initial Stock</label>
                      <input v-model.number="form.stock" type="number" min="0" class="w-full px-4 py-3 border border-slate-200/60 bg-white/60 rounded-xl focus:ring-4 focus:ring-rose-500/10 focus:border-rose-400 outline-none transition-all font-bold text-slate-900">
                  </div>
              </div>
              
              <div>
                  <label class="block text-sm font-bold text-slate-700 mb-1.5">Status</label>
                  <select v-model="form.status" class="w-full px-4 py-3 border border-slate-200/60 rounded-xl bg-white/60 focus:ring-4 focus:ring-rose-500/10 focus:border-rose-400 outline-none transition-all font-medium text-slate-900">
                      <option value="active">Active (Visible)</option>
                      <option value="draft">Draft (Hidden)</option>
                      <option value="archived">Archived</option>
                  </select>
              </div>

              <!-- Product Type -->
              <div>
                  <label class="block text-sm font-bold text-slate-700 mb-2">Tipe Produk</label>
                  <div class="grid grid-cols-2 gap-3">
                      <button type="button" @click="form.type = 'ready'"
                          class="p-3 rounded-xl border-2 text-center transition-all"
                          :class="form.type === 'ready' ? 'border-emerald-400 bg-emerald-50' : 'border-slate-200/60 bg-white/60 hover:border-slate-300'">
                          <span class="block text-xl mb-1">✅</span>
                          <span class="block text-xs font-black" :class="form.type === 'ready' ? 'text-emerald-700' : 'text-slate-600'">Ready Stock</span>
                      </button>
                      <button type="button" @click="form.type = 'preorder'"
                          class="p-3 rounded-xl border-2 text-center transition-all"
                          :class="form.type === 'preorder' ? 'border-amber-400 bg-amber-50' : 'border-slate-200/60 bg-white/60 hover:border-slate-300'">
                          <span class="block text-xl mb-1">⏳</span>
                          <span class="block text-xs font-black" :class="form.type === 'preorder' ? 'text-amber-700' : 'text-slate-600'">Pre-order</span>
                      </button>
                  </div>
                  <div v-if="form.type === 'preorder'" class="mt-3">
                      <label class="block text-xs font-bold text-amber-700 mb-1">Estimasi Pengerjaan (hari)</label>
                      <input v-model.number="form.preorder_duration" type="number" min="1" placeholder="e.g. 7"
                          class="w-full px-4 py-3 border border-amber-200 rounded-xl bg-white focus:ring-4 focus:ring-amber-500/10 focus:border-amber-400 outline-none transition-all font-bold text-amber-800 text-sm">
                  </div>
              </div>

              <!-- Order Channels -->
              <div v-if="channels.length > 0">
                  <label class="block text-sm font-bold text-slate-700 mb-2">Platform Pemesanan</label>
                  <div class="grid grid-cols-2 gap-2">
                      <label v-for="ch in channels.filter(c => c.is_active)" :key="ch.id"
                          class="flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer transition-all"
                          :class="form.channelEntries?.some(e => e.channel_id === ch.id) ? 'border-rose-400 bg-rose-50' : 'border-slate-200/60 bg-white/60 hover:border-slate-300'">
                          <input type="checkbox"
                              :checked="form.channelEntries?.some(e => e.channel_id === ch.id)"
                              @change="() => {
                                  if (form.channelEntries?.some(e => e.channel_id === ch.id)) {
                                      form.channelEntries = form.channelEntries?.filter(e => e.channel_id !== ch.id);
                                  } else {
                                      form.channelEntries = [...(form.channelEntries || []), { channel_id: ch.id }];
                                  }
                              }"
                              class="w-4 h-4 rounded text-rose-600 border-slate-300 focus:ring-rose-500">
                          <span class="text-base">{{ ch.icon_url || '📦' }}</span>
                          <span class="text-sm font-bold text-slate-700">{{ ch.name }}</span>
                      </label>
                  </div>
              </div>

              <div>
                  <label class="block text-sm font-bold text-slate-700 mb-1.5">Description</label>
                  <textarea v-model="form.description" rows="3" class="w-full px-4 py-3 border border-slate-200/60 bg-white/60 rounded-xl focus:ring-4 focus:ring-rose-500/10 focus:border-rose-400 outline-none transition-all font-medium text-slate-900 resize-none"></textarea>
              </div>

              <div>
                  <label class="block text-sm font-bold text-slate-700 mb-1.5">Product Image</label>
                  <label class="border-2 border-dashed border-slate-300 rounded-2xl p-8 text-center bg-white/40 hover:bg-white/80 transition-all cursor-pointer group block relative overflow-hidden">
                      <input type="file" accept="image/*" @change="handleImageUpload" class="hidden">
                      
                      <div v-if="form.images && form.images.length > 0" class="absolute inset-0">
                          <img :src="form.images[0]" class="w-full h-full object-contain" />
                          <div class="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white">
                              <ImageIcon class="w-8 h-8 mb-2" />
                              <span class="font-bold text-sm">Change Image</span>
                          </div>
                      </div>
                      <div v-else>
                          <div class="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform shadow-sm">
                              <ImageIcon class="w-8 h-8 text-slate-400 group-hover:text-rose-400 transition-colors" />
                          </div>
                          <p class="text-sm text-slate-600 font-bold">Click to upload product image</p>
                          <p class="text-xs text-slate-400 mt-1 font-medium">JPEG, PNG, max 5MB</p>
                      </div>
                  </label>
              </div>
          </div>

          <!-- Step 2: Recipe -->
          <div v-else-if="currentStep === 2" class="p-8 space-y-6 animate-fade-in flex-1 bg-white/20">
              <div class="flex items-center justify-between mb-4 pb-4 border-b border-white/40">
                  <h2 class="text-xl font-heading font-bold text-slate-900">Build Recipe</h2>
                  <div class="text-right bg-white/60 px-4 py-2 rounded-xl shadow-sm border border-slate-200/50">
                      <p class="text-[10px] text-slate-500 uppercase font-black tracking-widest">Material Cost</p>
                      <p class="text-xl font-bold text-rose-600">Rp {{ calculatedBaseCost.toLocaleString() }}</p>
                  </div>
              </div>

              <!-- Add Material Form -->
              <div class="bg-white/60 p-5 rounded-2xl border border-slate-200/60 grid grid-cols-1 sm:grid-cols-12 gap-5 items-end shadow-sm">
                  <div class="sm:col-span-6">
                      <label class="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Material</label>
                      <select v-model="selectedMaterialId" class="w-full px-4 py-2.5 border border-slate-200/60 rounded-xl bg-white focus:border-rose-400 focus:ring-4 focus:ring-rose-500/10 outline-none transition-all text-sm font-medium text-slate-900">
                          <option value="" disabled>Select material...</option>
                          <option v-for="mat in materials" :key="mat.id" :value="mat.id">
                              {{ mat.name }} (Rp {{ mat.pricePerUnit }}/{{ mat.unit }})
                          </option>
                      </select>
                  </div>
                  <div class="sm:col-span-3">
                      <label class="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Quantity</label>
                      <input v-model.number="materialQty" type="number" min="1" class="w-full px-4 py-2.5 border border-slate-200/60 rounded-xl bg-white focus:border-rose-400 focus:ring-4 focus:ring-rose-500/10 outline-none transition-all text-sm font-bold text-slate-900">
                  </div>
                  <div class="sm:col-span-3">
                      <button @click="addMaterialToRecipe" :disabled="!selectedMaterialId" class="w-full py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md">
                          Add
                      </button>
                  </div>
              </div>

              <!-- Recipe List -->
              <div class="space-y-3 max-h-[300px] overflow-y-auto pr-2 scrollbar-hide">
                  <p v-if="!form.recipe || form.recipe.length === 0" class="text-center text-slate-400 py-10 text-sm font-medium bg-white/30 rounded-2xl border border-dashed border-slate-300">
                      No materials added yet. <br> Add items above to calculate cost.
                  </p>
                  <div v-for="(item, index) in form.recipe || []" :key="index" class="flex items-center justify-between bg-white/80 p-4 rounded-xl border border-slate-100 shadow-sm hover:shadow-md transition-all group">
                      <div class="flex items-center space-x-4">
                          <div class="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center font-bold text-slate-500">
                              {{ item.quantity }}
                          </div>
                          <div>
                              <p class="font-bold text-slate-900 text-sm">{{ getMaterialName(item.materialId) }}</p>
                              <p class="text-xs text-slate-500 font-medium mt-0.5">@ Rp {{ getMaterialCost(item.materialId, 1).toLocaleString() }}</p>
                          </div>
                      </div>
                      <div class="flex items-center gap-4">
                          <p class="font-bold text-slate-900 text-sm">Rp {{ getMaterialCost(item.materialId, item.quantity).toLocaleString() }}</p>
                          <button @click="removeMaterialFromRecipe(index)" class="text-slate-300 hover:text-red-500 transition-colors p-2 hover:bg-red-50 rounded-lg">
                              <Trash2 class="w-4 h-4" />
                          </button>
                      </div>
                  </div>
              </div>
          </div>

          <!-- Step 3: Pricing & Simulator -->
          <div v-else-if="currentStep === 3" class="p-8 space-y-8 animate-fade-in flex-1 bg-white/20">
              <h2 class="text-xl font-heading font-bold text-slate-900 mb-2">Pricing Calculator</h2>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <!-- Inputs -->
                  <div class="space-y-5">
                      <div class="bg-white/60 p-5 rounded-2xl border border-white/40 shadow-sm">
                          <label class="block text-[10px] font-black tracking-widest text-slate-500 uppercase mb-2">Base Material Cost (Auto)</label>
                          <div class="font-bold text-xl text-slate-800">
                             Rp {{ calculatedBaseCost.toLocaleString() }}
                          </div>
                      </div>

                      <div>
                          <label class="block text-[10px] font-black tracking-widest text-slate-500 uppercase mb-2 ml-1">Labor / Service Cost (Jasa)</label>
                          <div class="relative">
                            <span class="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">Rp</span>
                            <input v-model.number="form.laborCost" type="number" min="0" class="w-full pl-12 pr-4 py-3 border border-slate-200/60 rounded-xl bg-white/80 focus:ring-4 focus:ring-rose-500/10 focus:border-rose-400 outline-none transition-all font-bold text-slate-900">
                          </div>
                      </div>

                      <div>
                          <label class="block text-[10px] font-black tracking-widest text-slate-500 uppercase mb-2 ml-1">Selling Price</label>
                          <div class="relative">
                            <span class="absolute left-4 top-1/2 -translate-y-1/2 text-rose-400 font-bold">Rp</span>
                            <input v-model.number="form.sellingPrice" type="number" min="0" class="w-full pl-12 pr-4 py-4 border border-rose-200/60 rounded-2xl bg-white focus:ring-4 focus:ring-rose-500/20 focus:border-rose-500 outline-none transition-all font-black text-2xl text-rose-600 shadow-sm">
                          </div>
                      </div>
                      
                      <!-- Simulator -->
                      <div class="pt-6 border-t border-slate-200/50">
                          <div class="flex items-center gap-2 mb-3">
                             <div class="bg-rose-100 p-1.5 rounded-lg">
                                <Tag class="w-4 h-4 text-rose-600" />
                             </div>
                             <label class="block text-sm font-bold text-slate-900">Promo Simulator</label>
                          </div>
                          
                          <select v-model="selectedPromoId" class="w-full px-4 py-3 border border-slate-200/60 rounded-xl bg-white/80 text-sm font-medium focus:ring-4 focus:ring-rose-500/10 focus:border-rose-400 outline-none transition-all text-slate-800">
                                <option value="">Select Promo to Simulate</option>
                                <option v-for="promo in activePromos" :key="promo.id" :value="promo.id">
                                    {{ promo.name }} ({{ promo.type === 'percentage' ? promo.value + '%' : 'Rp ' + promo.value / 1000 + 'k' }})
                                </option>
                          </select>
                          
                          <div v-if="selectedPromoId" class="mt-4 bg-linear-to-br from-rose-50 to-pink-50 border border-rose-200/60 rounded-xl p-4 text-sm space-y-2 shadow-inner">
                               <div class="flex justify-between text-rose-800 font-medium">
                                   <span>Discount Applied</span>
                                   <span class="font-bold">- Rp {{ discountAmount.toLocaleString() }}</span>
                               </div>
                               <div class="flex justify-between font-black text-slate-900 text-lg pt-2 border-t border-rose-200">
                                   <span>Net Price</span>
                                   <span>Rp {{ netPrice.toLocaleString() }}</span>
                               </div>
                          </div>
                      </div>
                  </div>

                  <!-- Summary Box -->
                  <div class="bg-slate-900 text-white rounded-3xl p-8 flex flex-col justify-between shadow-2xl relative overflow-hidden">
                      <div class="absolute -top-24 -right-24 w-48 h-48 bg-rose-500/20 rounded-full blur-3xl"></div>
                      <div class="relative z-10 space-y-5">
                          <h3 class="text-sm font-black text-slate-400 uppercase tracking-widest mb-4">Cost Breakdown</h3>
                          <div class="flex justify-between items-center text-slate-300 text-sm font-medium">
                               <span>Materials</span>
                               <span class="font-bold text-white">Rp {{ calculatedBaseCost.toLocaleString() }}</span>
                          </div>
                          <div class="flex justify-between items-center text-slate-300 text-sm font-medium pb-5 border-b border-slate-700">
                               <span>Labor / Service</span>
                               <span class="font-bold text-white">Rp {{ (form.laborCost || 0).toLocaleString() }}</span>
                          </div>
                          <div class="flex justify-between items-center font-black text-xl pt-2">
                               <span>Total HPP</span>
                               <span class="text-rose-400 drop-shadow-md">Rp {{ totalHPP.toLocaleString() }}</span>
                          </div>
                      </div>

                      <div class="mt-10 pt-8 border-t border-slate-700/80 relative z-10">
                          <p class="text-[10px] text-slate-400 uppercase tracking-widest font-black mb-2">Estimated Profit</p>
                          <div class="flex flex-col gap-3">
                              <span class="text-4xl font-heading font-black text-white tracking-tight">
                                  Rp {{ (selectedPromoId ? netProfit : (form.sellingPrice - totalHPP)).toLocaleString() }}
                              </span>
                              <div class="flex items-center gap-3">
                                  <span 
                                    class="px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider"
                                    :class="(selectedPromoId ? netMargin : profitMargin) > 30 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : (selectedPromoId ? netMargin : profitMargin) > 0 ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'bg-red-500/20 text-red-400 border border-red-500/30'"
                                  >
                                      {{ (selectedPromoId ? netMargin : profitMargin).toFixed(1) }}% Margin
                                  </span>
                                  <span v-if="selectedPromoId" class="text-xs font-bold text-slate-500 bg-slate-800 px-2.5 py-1 rounded-md">Simulated</span>
                              </div>
                          </div>
                      </div>
                  </div>
              </div>
          </div>

          <!-- Footer Actions -->
          <div class="bg-white/60 backdrop-blur-md px-8 py-5 border-t border-white flex justify-between items-center rounded-b-3xl">
              <button 
                v-if="currentStep > 1" 
                @click="prevStep" 
                class="px-6 py-3 rounded-xl font-bold text-slate-600 bg-white/50 hover:bg-white hover:shadow-sm border border-slate-200/60 transition-all active:scale-95"
              >
                  Back
              </button>
              <div v-else></div> <!-- Spacer -->

              <button 
                v-if="currentStep < 3" 
                @click="nextStep" 
                class="px-6 py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 shadow-md transition-all flex items-center active:scale-95"
              >
                  Next Step <ArrowRight class="w-4 h-4 ml-2" />
              </button>
              
              <button 
                v-else
                @click="submitProduct" 
                :disabled="productLoading"
                class="px-8 py-3 bg-linear-to-r from-rose-500 to-rose-600 text-white rounded-xl font-bold hover:shadow-glow-rose transition-all flex items-center disabled:opacity-70 disabled:cursor-not-allowed active:scale-95 border border-rose-400/30"
              >
                  <span v-if="productLoading" class="flex items-center">
                      <div class="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Saving...
                  </span>
                  <span v-else class="flex items-center">
                      {{ isEditing ? 'Update Product' : 'Create Product' }}
                      <component :is="isEditing ? Save : Check" class="w-4 h-4 ml-2" />
                  </span>
              </button>
          </div>
      </div>
  </div>
</template>
