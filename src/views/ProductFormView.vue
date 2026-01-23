<script setup lang="ts">
import { ref, computed, onMounted, reactive, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useInventory } from '@/composables/useInventory';
import { useProduct } from '@/composables/useProduct';
import { usePromo } from '@/composables/usePromo';
import type { ProductInput, RecipeItem } from '@/types/product';
import type { Material } from '@/types/inventory';
import { 
    ArrowLeft, 
    ArrowRight, 
    Check, 
    Plus, 
    Trash2, 
    Calculator,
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

// Form State
const currentStep = ref(1);
const isEditing = ref(false);
const editingId = ref('');

const form = reactive<ProductInput>({
    name: '',
    description: '',
    category: 'bouquet',
    images: [],
    baseCost: 0,
    laborCost: 0,
    sellingPrice: 0,
    stock: 0,
    status: 'active',
    recipe: []
});

// Recipe Builder State
const selectedMaterialId = ref('');
const materialQty = ref(1);

// Simulator State
const selectedPromoId = ref('');

onMounted(async () => {
    await Promise.all([
        fetchMaterials(),
        fetchProducts(), // Ensure products are loaded for edit
        fetchPromos()
    ]);

    // Check for Edit Mode
    const editId = route.query.edit as string;
    if (editId) {
        const productToEdit = products.value.find(p => p.id === editId);
        if (productToEdit) {
            isEditing.value = true;
            editingId.value = editId;
            
            // Populate Form
            form.name = productToEdit.name;
            form.description = productToEdit.description;
            form.category = productToEdit.category;
            form.images = [...productToEdit.images];
            form.baseCost = productToEdit.baseCost;
            form.laborCost = productToEdit.laborCost;
            form.sellingPrice = productToEdit.sellingPrice;
            form.stock = productToEdit.stock;
            form.status = productToEdit.status;
            // Deep copy recipe
            form.recipe = productToEdit.recipe.map(r => ({ ...r }));
        }
    }
});

// Computed
const steps = [
    { id: 1, title: 'Basic Info', icon: Info },
    { id: 2, title: 'Recipe', icon: Layers },
    { id: 3, title: 'Pricing & Sim', icon: DollarSign },
];

const selectedMaterial = computed(() => {
    return materials.value.find(m => m.id === selectedMaterialId.value);
});

// Calculate Dynamic Base Cost from Recipe
const calculatedBaseCost = computed(() => {
    return form.recipe.reduce((total, item) => {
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
    const existing = form.recipe.find(r => r.materialId === selectedMaterialId.value);
    if (existing) {
        existing.quantity += materialQty.value;
    } else {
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
    form.recipe.splice(index, 1);
};

const getMaterialName = (id: string) => {
    return materials.value.find(m => m.id === id)?.name || 'Unknown';
};

const getMaterialCost = (id: string, qty: number) => {
    const mat = materials.value.find(m => m.id === id);
    return mat ? mat.pricePerUnit * qty : 0;
};

const submitProduct = async () => {
    // Sync calculated basePrice before save
    form.baseCost = calculatedBaseCost.value;
    
    // Add dummy image if empty
    if (form.images.length === 0) {
        form.images.push('https://images.unsplash.com/photo-1591886960571-74d43a9d4166?w=800&auto=format&fit=crop');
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
  <div class="max-w-3xl mx-auto pb-20">
      <!-- Header -->
      <div class="flex items-center mb-6">
          <button @click="router.back()" class="mr-4 p-2 hover:bg-gray-100 rounded-full transition-colors">
              <ArrowLeft class="w-5 h-5 text-gray-500" />
          </button>
          <h1 class="text-2xl font-bold text-gray-900">
              {{ isEditing ? 'Edit Product' : 'Create New Product' }}
          </h1>
      </div>

      <!-- Stepper -->
      <div class="mb-8">
          <div class="flex items-center justify-between relative">
              <div class="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-gray-200 z-0"></div>
              <div 
                v-for="step in steps" 
                :key="step.id" 
                class="relative z-10 flex flex-col items-center bg-gray-50 px-2"
              >
                  <div 
                    class="w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300"
                    :class="currentStep >= step.id 
                        ? 'bg-rose-600 border-rose-600 text-white shadow-lg shadow-rose-200' 
                        : 'bg-white border-gray-300 text-gray-400'"
                  >
                      <component :is="step.icon" class="w-5 h-5" />
                  </div>
                  <span 
                    class="text-xs font-semibold mt-2 transition-colors"
                    :class="currentStep >= step.id ? 'text-rose-700' : 'text-gray-400'"
                  >
                      {{ step.title }}
                  </span>
              </div>
          </div>
      </div>

      <!-- Form Content -->
      <div class="bg-white rounded-2xl border border-gray-100 shadow-xl overflow-hidden min-h-[400px] flex flex-col">
          
          <!-- Step 1: Info -->
          <div v-if="currentStep === 1" class="p-8 space-y-6 animate-fade-in flex-1">
              <h2 class="text-xl font-bold text-gray-900 mb-4">Product Details</h2>
              
              <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1">Product Name</label>
                  <input v-model="form.name" type="text" placeholder="e.g. Red Rose Bouquet" class="w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none transition-all">
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                      <label class="block text-sm font-medium text-gray-700 mb-1">Category</label>
                      <select v-model="form.category" class="w-full px-4 py-3 border rounded-xl bg-white focus:border-rose-500 outline-none">
                          <option value="bouquet">Bouquet</option>
                          <option value="box">Flower Box</option>
                          <option value="standing">Standing Flower</option>
                          <option value="custom">Custom</option>
                      </select>
                  </div>
                  <div>
                      <label class="block text-sm font-medium text-gray-700 mb-1">Initial Stock</label>
                      <input v-model.number="form.stock" type="number" min="0" class="w-full px-4 py-3 border rounded-xl focus:border-rose-500 outline-none">
                  </div>
              </div>
              
              <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1">Status</label>
                  <select v-model="form.status" class="w-full px-4 py-3 border rounded-xl bg-white focus:border-rose-500 outline-none">
                      <option value="active">Active (Visible)</option>
                      <option value="draft">Draft (Hidden)</option>
                      <option value="archived">Archived</option>
                  </select>
              </div>

              <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1">Description</label>
                  <textarea v-model="form.description" rows="3" class="w-full px-4 py-3 border rounded-xl focus:border-rose-500 outline-none resize-none"></textarea>
              </div>

              <div class="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:bg-gray-50 transition-colors cursor-pointer">
                  <ImageIcon class="w-10 h-10 text-gray-300 mx-auto mb-2" />
                  <p class="text-sm text-gray-500 font-medium">Click to upload product image</p>
                  <p class="text-xs text-gray-400 mt-1">(Image upload simulated)</p>
              </div>
          </div>

          <!-- Step 2: Recipe -->
          <div v-else-if="currentStep === 2" class="p-8 space-y-6 animate-fade-in flex-1">
              <div class="flex items-center justify-between mb-2">
                  <h2 class="text-xl font-bold text-gray-900">Build Recipe</h2>
                  <div class="text-right">
                      <p class="text-xs text-gray-500 uppercase font-medium">Material Cost</p>
                      <p class="text-xl font-bold text-rose-600">Rp {{ calculatedBaseCost.toLocaleString() }}</p>
                  </div>
              </div>

              <!-- Add Material Form -->
              <div class="bg-gray-50 p-4 rounded-xl border border-gray-200 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
                  <div class="sm:col-span-6">
                      <label class="block text-xs font-bold text-gray-500 uppercase mb-1">Material</label>
                      <select v-model="selectedMaterialId" class="w-full px-3 py-2 border rounded-lg bg-white focus:border-rose-500 outline-none text-sm">
                          <option value="" disabled>Select material...</option>
                          <option v-for="mat in materials" :key="mat.id" :value="mat.id">
                              {{ mat.name }} (Rp {{ mat.pricePerUnit }}/{{ mat.unit }})
                          </option>
                      </select>
                  </div>
                  <div class="sm:col-span-3">
                      <label class="block text-xs font-bold text-gray-500 uppercase mb-1">Quantity</label>
                      <input v-model.number="materialQty" type="number" min="1" class="w-full px-3 py-2 border rounded-lg focus:border-rose-500 outline-none text-sm">
                  </div>
                  <div class="sm:col-span-3">
                      <button @click="addMaterialToRecipe" :disabled="!selectedMaterialId" class="w-full py-2 bg-slate-900 text-white rounded-lg text-sm font-bold hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed">
                          Add
                      </button>
                  </div>
              </div>

              <!-- Recipe List -->
              <div class="space-y-3 max-h-[300px] overflow-y-auto pr-2">
                  <p v-if="form.recipe.length === 0" class="text-center text-gray-400 py-8 text-sm italic">
                      No materials added yet. Add items above to calculate cost.
                  </p>
                  <div v-for="(item, index) in form.recipe" :key="index" class="flex items-center justify-between bg-white p-3 rounded-lg border border-gray-100 shadow-sm hover:border-gray-200 transition-colors">
                      <div>
                          <p class="font-bold text-gray-800 text-sm">{{ getMaterialName(item.materialId) }}</p>
                          <p class="text-xs text-gray-500">{{ item.quantity }} x Rp {{ getMaterialCost(item.materialId, 1).toLocaleString() }}</p>
                      </div>
                      <div class="flex items-center gap-4">
                          <p class="font-bold text-gray-900 text-sm">Rp {{ getMaterialCost(item.materialId, item.quantity).toLocaleString() }}</p>
                          <button @click="removeMaterialFromRecipe(index)" class="text-gray-400 hover:text-red-500 transition-colors">
                              <Trash2 class="w-4 h-4" />
                          </button>
                      </div>
                  </div>
              </div>
          </div>

          <!-- Step 3: Pricing & Simulator -->
          <div v-else-if="currentStep === 3" class="p-8 space-y-6 animate-fade-in flex-1">
              <h2 class="text-xl font-bold text-gray-900 mb-4">Pricing Calculator</h2>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <!-- Inputs -->
                  <div class="space-y-4">
                      <div>
                          <label class="block text-sm font-medium text-gray-700 mb-1">Base Material Cost (Auto)</label>
                          <div class="px-4 py-3 bg-gray-100 rounded-xl font-bold text-gray-600">
                             Rp {{ calculatedBaseCost.toLocaleString() }}
                          </div>
                      </div>

                      <div>
                          <label class="block text-sm font-medium text-gray-700 mb-1">Labor / Service Cost (Jasa)</label>
                          <div class="relative">
                            <span class="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold">Rp</span>
                            <input v-model.number="form.laborCost" type="number" min="0" class="w-full pl-10 pr-4 py-3 border rounded-xl focus:border-rose-500 outline-none">
                          </div>
                      </div>

                      <div>
                          <label class="block text-sm font-medium text-gray-700 mb-1">Selling Price</label>
                          <div class="relative">
                            <span class="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold">Rp</span>
                            <input v-model.number="form.sellingPrice" type="number" min="0" class="w-full pl-10 pr-4 py-3 border rounded-xl ring-1 ring-rose-100 focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none font-bold text-lg text-rose-600">
                          </div>
                      </div>
                      
                      <!-- Simulator -->
                      <div class="pt-6 border-t border-gray-100">
                          <div class="flex items-center gap-2 mb-2">
                             <Tag class="w-4 h-4 text-rose-500" />
                             <label class="block text-sm font-bold text-gray-700">Promo Simulator</label>
                          </div>
                          
                          <select v-model="selectedPromoId" class="w-full px-4 py-2 border rounded-xl bg-gray-50 text-sm focus:border-rose-500 outline-none">
                                <option value="">Select Promo to Simulate</option>
                                <option v-for="promo in activePromos" :key="promo.id" :value="promo.id">
                                    {{ promo.name }} ({{ promo.type === 'percentage' ? promo.value + '%' : 'Rp ' + promo.value / 1000 + 'k' }})
                                </option>
                          </select>
                          
                          <div v-if="selectedPromoId" class="mt-3 bg-rose-50 border border-rose-100 rounded-xl p-3 text-sm space-y-1">
                               <div class="flex justify-between text-rose-800">
                                   <span>Discount</span>
                                   <span class="font-bold">- Rp {{ discountAmount.toLocaleString() }}</span>
                               </div>
                               <div class="flex justify-between font-bold text-gray-900">
                                   <span>Net Price</span>
                                   <span>Rp {{ netPrice.toLocaleString() }}</span>
                               </div>
                          </div>
                      </div>
                  </div>

                  <!-- Summary Box -->
                  <div class="bg-slate-900 text-white rounded-2xl p-6 flex flex-col justify-between shadow-xl shadow-slate-200">
                      <div class="space-y-4">
                          <div class="flex justify-between items-center text-slate-400 text-sm">
                               <span>Materials</span>
                               <span>Rp {{ calculatedBaseCost.toLocaleString() }}</span>
                          </div>
                          <div class="flex justify-between items-center text-slate-400 text-sm pb-4 border-b border-slate-700">
                               <span>Labor</span>
                               <span>Rp {{ (form.laborCost || 0).toLocaleString() }}</span>
                          </div>
                          <div class="flex justify-between items-center font-bold text-lg">
                               <span>Total HPP</span>
                               <span class="text-emerald-400">Rp {{ totalHPP.toLocaleString() }}</span>
                          </div>
                      </div>

                      <div class="mt-8 pt-6 border-t border-slate-700">
                          <p class="text-sm text-slate-400 mb-1">Estimated Profit</p>
                          <div class="flex items-end justify-between">
                              <span class="text-3xl font-bold">
                                  Rp {{ (selectedPromoId ? netProfit : (form.sellingPrice - totalHPP)).toLocaleString() }}
                              </span>
                              <div class="flex flex-col items-end">
                                  <span 
                                    class="px-2 py-1 rounded-lg text-xs font-bold mb-1"
                                    :class="(selectedPromoId ? netMargin : profitMargin) > 30 ? 'bg-emerald-500 text-white' : (selectedPromoId ? netMargin : profitMargin) > 0 ? 'bg-amber-500 text-white' : 'bg-red-500 text-white'"
                                  >
                                      {{ (selectedPromoId ? netMargin : profitMargin).toFixed(1) }}% Margin
                                  </span>
                                  <span v-if="selectedPromoId" class="text-[10px] text-slate-400">Using Net Price</span>
                              </div>
                          </div>
                      </div>
                  </div>
              </div>
          </div>

          <!-- Footer Actions -->
          <div class="bg-gray-50 px-8 py-5 border-t border-gray-100 flex justify-between items-center">
              <button 
                v-if="currentStep > 1" 
                @click="prevStep" 
                class="px-6 py-2.5 rounded-xl font-medium text-gray-600 hover:bg-white hover:shadow-sm border border-transparent hover:border-gray-200 transition-all"
              >
                  Back
              </button>
              <div v-else></div> <!-- Spacer -->

              <button 
                v-if="currentStep < 3" 
                @click="nextStep" 
                class="px-6 py-2.5 bg-slate-900 text-white rounded-xl font-medium hover:bg-slate-800 shadow-lg shadow-slate-200 transition-all flex items-center"
              >
                  Next Step <ArrowRight class="w-4 h-4 ml-2" />
              </button>
              
              <button 
                v-else
                @click="submitProduct" 
                :disabled="productLoading"
                class="px-6 py-2.5 bg-rose-600 text-white rounded-xl font-medium hover:bg-rose-700 shadow-lg shadow-rose-200 transition-all flex items-center disabled:opacity-70 disabled:cursor-not-allowed"
              >
                  <span v-if="productLoading">Saving...</span>
                  <span v-else class="flex items-center">
                      {{ isEditing ? 'Update Product' : 'Create Product' }}
                      <component :is="isEditing ? Save : Check" class="w-4 h-4 ml-2" />
                  </span>
              </button>
          </div>
      </div>
  </div>
</template>
