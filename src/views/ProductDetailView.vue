<script setup lang="ts">
import { ref, computed, onMounted, reactive, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useProduct } from '@/composables/useProduct';
import { usePromo } from '@/composables/usePromo';
import { useInventory } from '@/composables/useInventory';
import type { Product, ProductInput } from '@/types/product';
import 
{ 
    ArrowLeft, 
    Edit, 
    Package, 
    Layers, 
    TrendingUp,
    Tag,
    Calculator,
    Save,
    Trash2,
    Image as ImageIcon,
    Check,
    AlertCircle,
    Info
} from 'lucide-vue-next';

const route = useRoute();
const router = useRouter();
const { products, fetchProducts, updateProduct, loading: productLoading } = useProduct();
const { materials, fetchMaterials } = useInventory();
const { activePromos, fetchPromos } = usePromo();

const loading = ref(true);
const product = ref<Product | null>(null);
const activeTab = ref('overview');

// Edit States for Tabs
const isSaving = ref(false);
const showSaveSuccess = ref(false);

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

// Recipe Builder State (Local to this view)
const selectedMaterialId = ref('');
const materialQty = ref(1);

// Simulator State
const selectedPromoId = ref<string>('');

onMounted(async () => {
    await Promise.all([
        fetchProducts(),
        fetchMaterials(),
        fetchPromos()
    ]);
    
    loadProductData();
});

const loadProductData = () => {
    const id = route.params.id as string;
    const found = products.value.find(p => p.id === id);
    if (found) {
        product.value = found;
        // Sync Form
        form.name = found.name;
        form.description = found.description;
        form.category = found.category;
        form.images = [...found.images];
        form.baseCost = found.baseCost;
        form.laborCost = found.laborCost;
        form.sellingPrice = found.sellingPrice;
        form.stock = found.stock;
        form.status = found.status;
        form.recipe = found.recipe.map(r => ({ ...r }));
    }
    loading.value = false;
};

// --- COMPUTED PROPERTIES ---

// Materials Helper
const getMaterialName = (id: string) => materials.value.find(m => m.id === id)?.name || 'Unknown';
const getMaterialPrice = (id: string) => materials.value.find(m => m.id === id)?.pricePerUnit || 0;

// Dynamic Calculations based on FORM (for real-time editing)
const calculatedBaseCost = computed(() => {
    return form.recipe.reduce((total, item) => {
        return total + (getMaterialPrice(item.materialId) * item.quantity);
    }, 0);
});

const totalHPP = computed(() => calculatedBaseCost.value + (form.laborCost || 0));

const profitMargin = computed(() => {
    if (form.sellingPrice <= 0) return 0;
    return ((form.sellingPrice - totalHPP.value) / form.sellingPrice) * 100;
});

// Simulator
const selectedPromo = computed(() => activePromos.value.find(p => p.id === selectedPromoId.value));
const discountAmount = computed(() => {
    if (!selectedPromo.value) return 0;
    if (selectedPromo.value.minOrderAmount && form.sellingPrice < selectedPromo.value.minOrderAmount) return 0;
    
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

const saveChanges = async () => {
    if (!product.value) return;
    isSaving.value = true;
    
    // Auto update base cost from latest recipe
    form.baseCost = calculatedBaseCost.value;
    
    await updateProduct(product.value.id, form);
    
    // Refresh local state
    product.value = { ...product.value, ...form };
    
    isSaving.value = false;
    showSaveSuccess.value = true;
    setTimeout(() => showSaveSuccess.value = false, 3000);
};

const addMaterialToRecipe = () => {
    if (!selectedMaterialId.value || materialQty.value <= 0) return;
    const existing = form.recipe.find(r => r.materialId === selectedMaterialId.value);
    if (existing) {
        existing.quantity += materialQty.value;
    } else {
        form.recipe.push({ materialId: selectedMaterialId.value, quantity: materialQty.value });
    }
    selectedMaterialId.value = '';
    materialQty.value = 1;
};

const removeMaterial = (index: number) => {
    form.recipe.splice(index, 1);
};

const getStatusColor = (status: string) => {
    switch(status) {
        case 'active': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
        case 'draft': return 'bg-amber-100 text-amber-700 border-amber-200';
        case 'archived': return 'bg-gray-100 text-gray-600 border-gray-200';
        default: return 'bg-gray-100 text-gray-600 border-gray-200';
    }
};
</script>

<template>
    <div class="max-w-7xl mx-auto p-6 pb-20">
        <!-- Navigation -->
        <button @click="router.back()" class="flex items-center text-gray-500 hover:text-rose-600 mb-6 transition-colors font-medium group">
            <div class="w-8 h-8 rounded-full bg-white border border-gray-200 flex items-center justify-center mr-2 shadow-sm group-hover:border-rose-200 group-hover:bg-rose-50 transition-colors">
                 <ArrowLeft class="w-4 h-4" />
            </div>
            Back to Products
        </button>

        <div v-if="loading" class="text-center py-20">
            <div class="animate-spin w-10 h-10 border-4 border-rose-500 border-t-transparent rounded-full mx-auto mb-4"></div>
            <p class="text-gray-500">Loading product...</p>
        </div>

        <div v-else-if="!product" class="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-300">
            <Package class="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h2 class="text-xl font-bold text-gray-900">Product Not Found</h2>
        </div>

        <div v-else class="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fade-in">
            
            <!-- LEFT COLUMN: Profile & Quick Stats -->
            <div class="lg:col-span-4 space-y-6">
                <!-- Main Card -->
                <div class="bg-white rounded-3xl p-6 border border-gray-100 shadow-xl shadow-rose-100/50 relative overflow-hidden">
                    <div class="absolute top-0 right-0 w-32 h-32 bg-rose-50 rounded-bl-full -z-0"></div>
                    
                    <div class="relative z-10 text-center">
                        <div class="w-48 h-48 mx-auto rounded-2xl overflow-hidden shadow-lg border-4 border-white mb-6 group cursor-pointer relative">
                             <img :src="form.images[0] || 'https://via.placeholder.com/400'" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110">
                             <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white font-medium text-sm">
                                Change Image
                             </div>
                        </div>

                        <span class="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-3" :class="getStatusColor(form.status)">
                             {{ form.status }}
                        </span>

                        <h1 class="text-2xl font-bold text-gray-900 mb-1">{{ form.name }}</h1>
                        <p class="text-gray-500 text-sm mb-6">{{ form.category }}</p>

                        <div class="grid grid-cols-2 gap-4 text-left">
                            <div class="bg-gray-50 p-4 rounded-xl border border-gray-100">
                                <p class="text-[10px] text-gray-400 font-bold uppercase mb-1">Stock</p>
                                <p class="text-lg font-bold text-gray-900">{{ form.stock }} <span class="text-xs font-normal text-gray-400">pcs</span></p>
                            </div>
                            <div class="bg-gray-50 p-4 rounded-xl border border-gray-100">
                                <p class="text-[10px] text-gray-400 font-bold uppercase mb-1">Price</p>
                                <p class="text-lg font-bold text-rose-600">Rp {{ (form.sellingPrice/1000).toFixed(0) }}k</p>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Last Updated -->
                <div class="bg-gray-50 rounded-xl p-4 text-center">
                    <p class="text-xs text-gray-400">Last updated {{ new Date().toLocaleDateString() }}</p>
                </div>
            </div>

            <!-- RIGHT COLUMN: Management Tabs -->
            <div class="lg:col-span-8 space-y-6">
                
                <!-- Tabs Header -->
                <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-1.5 flex gap-1">
                    <button 
                        v-for="tab in ['overview', 'recipe', 'settings']" 
                        :key="tab"
                        @click="activeTab = tab"
                        class="flex-1 px-4 py-3 text-sm font-bold rounded-xl transition-all capitalize"
                        :class="activeTab === tab ? 'bg-slate-900 text-white shadow-md' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'"
                    >
                        {{ tab }}
                    </button>
                    <!-- Global Save Button (visible if activeTab is not overview, or always) -->
                     <button 
                        @click="saveChanges"
                        :disabled="isSaving"
                        class="px-6 py-2 bg-rose-600 text-white rounded-xl font-bold text-sm hover:bg-rose-700 transition-colors flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed ml-2"
                    >
                        <Save v-if="!isSaving" class="w-4 h-4" />
                        <span v-else class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                        {{ isSaving ? 'Saving...' : 'Save' }}
                    </button>
                </div>

                <!-- Success Message -->
                <div v-if="showSaveSuccess" class="bg-emerald-50 text-emerald-600 px-4 py-3 rounded-xl flex items-center gap-2 text-sm font-bold animate-fade-in">
                    <Check class="w-4 h-4" /> Changes saved successfully!
                </div>

                <!-- TAB: OVERVIEW -->
                <div v-if="activeTab === 'overview'" class="space-y-6 animate-fade-in">
                    
                    <!-- Top Stats Row -->
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
                            <div class="flex items-center gap-2 mb-2 text-gray-400">
                                <Layers class="w-4 h-4" /> <span class="text-xs font-bold uppercase">Total HPP</span>
                            </div>
                            <p class="text-2xl font-bold text-slate-800">Rp {{ totalHPP.toLocaleString() }}</p>
                        </div>
                         <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
                            <div class="flex items-center gap-2 mb-2 text-gray-400">
                                <TrendingUp class="w-4 h-4" /> <span class="text-xs font-bold uppercase">Base Margin</span>
                            </div>
                            <p class="text-2xl font-bold" :class="profitMargin > 30 ? 'text-emerald-500' : 'text-amber-500'">{{ profitMargin.toFixed(1) }}%</p>
                        </div>
                         <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
                            <div class="flex items-center gap-2 mb-2 text-gray-400">
                                <DollarSign class="w-4 h-4" /> <span class="text-xs font-bold uppercase">Potential Profit</span>
                            </div>
                            <p class="text-2xl font-bold text-rose-600">Rp {{ (form.sellingPrice - totalHPP).toLocaleString() }}</p>
                        </div>
                    </div>

                    <!-- Profit Simulator -->
                    <div class="bg-slate-900 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden">
                        <div class="absolute top-0 right-0 w-64 h-64 bg-rose-500/10 rounded-bl-full -z-0"></div>
                        
                        <div class="relative z-10">
                            <h3 class="text-lg font-bold mb-6 flex items-center gap-2">
                                <Calculator class="w-5 h-5 text-rose-400" /> Profit Simulator
                            </h3>

                            <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div>
                                    <label class="block text-xs font-bold text-slate-400 uppercase mb-2">Simulate Promo</label>
                                    <select v-model="selectedPromoId" class="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm focus:border-rose-500 outline-none text-white">
                                        <option value="">No Promo Applied</option>
                                        <option v-for="promo in activePromos" :key="promo.id" :value="promo.id">
                                            {{ promo.name }} ({{ promo.type === 'percentage' ? promo.value + '%' : '-Rp ' + (promo.value/1000) + 'k' }})
                                        </option>
                                    </select>
                                    <p class="text-xs text-slate-500 mt-2">
                                        <Info class="w-3 h-3 inline mr-1" /> This simulation does not affect the actual product price.
                                    </p>
                                </div>

                                <div class="space-y-3 bg-slate-800/50 p-4 rounded-xl border border-slate-700">
                                    <div class="flex justify-between text-sm">
                                        <span class="text-slate-400">Selling Price</span>
                                        <span class="font-bold">Rp {{ form.sellingPrice.toLocaleString() }}</span>
                                    </div>
                                    <div class="flex justify-between text-sm text-rose-400" v-if="selectedPromo">
                                        <span>Discount</span>
                                        <span class="font-bold">- Rp {{ discountAmount.toLocaleString() }}</span>
                                    </div>
                                    <div class="h-px bg-slate-700 my-2"></div>
                                    <div class="flex justify-between items-end">
                                        <div>
                                            <p class="text-xs text-slate-400 font-bold uppercase">Net Profit</p>
                                            <p class="text-2xl font-bold text-emerald-400">Rp {{ netProfit.toLocaleString() }}</p>
                                        </div>
                                        <div class="text-right">
                                             <span class="px-2 py-1 rounded bg-slate-700 text-xs font-bold" :class="netMargin > 30 ? 'text-emerald-400' : 'text-amber-400'">
                                                 {{ netMargin.toFixed(1) }}% Margin
                                             </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- TAB: RECIPE (Manufacturing) -->
                <div v-else-if="activeTab === 'recipe'" class="space-y-6 animate-fade-in">
                    <div class="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                        <div class="p-6 border-b border-gray-100 flex justify-between items-center">
                            <div>
                                <h3 class="text-lg font-bold text-gray-900">Composition & Materials</h3>
                                <p class="text-sm text-gray-500">Manage what goes into this product.</p>
                            </div>
                             <div class="text-right">
                                <p class="text-xs text-gray-400 font-bold uppercase">Material Cost</p>
                                <p class="text-xl font-bold text-rose-600">Rp {{ calculatedBaseCost.toLocaleString() }}</p>
                            </div>
                        </div>
                        
                        <div class="p-6 bg-gray-50/50">
                             <!-- Add Material Interface -->
                             <div class="bg-white p-4 rounded-xl shadow-sm border border-gray-200 mb-6">
                                <h4 class="text-xs font-bold text-gray-500 uppercase mb-3">Add Material</h4>
                                <div class="flex flex-col sm:flex-row gap-3">
                                    <select v-model="selectedMaterialId" class="flex-1 px-3 py-2 border rounded-lg text-sm bg-gray-50 focus:bg-white focus:border-rose-500 outline-none">
                                        <option value="" disabled>Select material...</option>
                                        <option v-for="mat in materials" :key="mat.id" :value="mat.id">
                                            {{ mat.name }} (Rp {{ mat.pricePerUnit }}/{{ mat.unit }})
                                        </option>
                                    </select>
                                    <input v-model.number="materialQty" type="number" min="1" placeholder="Qty" class="w-24 px-3 py-2 border rounded-lg text-sm outline-none focus:border-rose-500">
                                    <button @click="addMaterialToRecipe" :disabled="!selectedMaterialId" class="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-slate-800 disabled:opacity-50">
                                        Add
                                    </button>
                                </div>
                             </div>

                             <!-- Recipe List -->
                             <div class="space-y-3">
                                <div v-for="(item, index) in form.recipe" :key="index" class="flex items-center justify-between bg-white p-4 rounded-xl border border-gray-100 shadow-sm group hover:border-rose-200 transition-colors">
                                    <div class="flex items-center gap-4">
                                        <div class="w-10 h-10 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center font-bold text-sm">
                                            {{ item.quantity }}x
                                        </div>
                                        <div>
                                            <p class="font-bold text-gray-900 text-sm">{{ getMaterialName(item.materialId) }}</p>
                                            <p class="text-xs text-gray-500">@ Rp {{ getMaterialPrice(item.materialId).toLocaleString() }}</p>
                                        </div>
                                    </div>
                                    <div class="flex items-center gap-6">
                                        <span class="font-bold text-gray-700">Rp {{ (getMaterialPrice(item.materialId) * item.quantity).toLocaleString() }}</span>
                                        <button @click="removeMaterial(index)" class="text-gray-300 hover:text-red-500 transition-colors">
                                            <Trash2 class="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                                
                                <div v-if="form.recipe.length === 0" class="text-center py-10 text-gray-400">
                                    <Package class="w-12 h-12 mx-auto mb-2 opacity-20" />
                                    <p class="text-sm">No materials added yet.</p>
                                </div>
                             </div>
                        </div>
                    </div>
                </div>

                <!-- TAB: SETTINGS (Pricing & Info) -->
                <div v-else-if="activeTab === 'settings'" class="space-y-6 animate-fade-in">
                    
                    <!-- Basic Info Card -->
                    <div class="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
                        <h3 class="text-lg font-bold text-gray-900 mb-6">Basic Information</h3>
                        <div class="space-y-4">
                            <div>
                                <label class="block text-sm font-bold text-gray-700 mb-1">Product Name</label>
                                <input v-model="form.name" type="text" class="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-rose-500 outline-none transition-all">
                            </div>
                            <div class="grid grid-cols-2 gap-4">
                                <div>
                                    <label class="block text-sm font-bold text-gray-700 mb-1">Category</label>
                                    <select v-model="form.category" class="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-rose-500 outline-none bg-white">
                                        <option value="bouquet">Bouquet</option>
                                        <option value="box">Flower Box</option>
                                        <option value="standing">Standing</option>
                                        <option value="custom">Custom</option>
                                    </select>
                                </div>
                                <div>
                                    <label class="block text-sm font-bold text-gray-700 mb-1">Current Stock</label>
                                    <input v-model.number="form.stock" type="number" class="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-rose-500 outline-none">
                                </div>
                            </div>
                            <div>
                                <label class="block text-sm font-bold text-gray-700 mb-1">Description</label>
                                <textarea v-model="form.description" rows="3" class="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-rose-500 outline-none resize-none"></textarea>
                            </div>
                            <div>
                                <label class="block text-sm font-bold text-gray-700 mb-1">Status</label>
                                <div class="flex gap-4">
                                    <label v-for="s in ['active', 'draft', 'archived']" :key="s" class="flex items-center gap-2 cursor-pointer">
                                        <input type="radio" v-model="form.status" :value="s" class="text-rose-600 focus:ring-rose-500">
                                        <span class="capitalize text-sm">{{ s }}</span>
                                    </label>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Pricing Mechanism Card -->
                    <div class="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
                        <h3 class="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                            <DollarSign class="w-5 h-5 text-rose-500" /> Pricing Strategy
                        </h3>
                        
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div class="space-y-4">
                                <div class="p-4 bg-gray-50 rounded-xl border border-gray-200">
                                    <label class="block text-xs font-bold text-gray-400 uppercase mb-1">Base Material Cost (Auto)</label>
                                    <p class="text-xl font-bold text-gray-900">Rp {{ calculatedBaseCost.toLocaleString() }}</p>
                                </div>
                                <div>
                                    <label class="block text-sm font-bold text-gray-700 mb-1">Labor Cost (Jasa)</label>
                                    <div class="relative">
                                        <span class="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold">Rp</span>
                                        <input v-model.number="form.laborCost" type="number" class="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:border-rose-500 outline-none">
                                    </div>
                                    <p class="text-xs text-gray-400 mt-1">Cost for assembly, arrangement, handling.</p>
                                </div>
                            </div>

                            <div class="space-y-4">
                                <div>
                                    <label class="block text-sm font-bold text-gray-700 mb-1">Selling Price</label>
                                    <div class="relative">
                                        <span class="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold">Rp</span>
                                        <input v-model.number="form.sellingPrice" type="number" class="w-full pl-10 pr-4 py-3 rounded-xl border-2 border-rose-100 focus:border-rose-500 outline-none font-bold text-gray-900 text-lg">
                                    </div>
                                </div>

                                <div class="bg-slate-900 rounded-xl p-4 text-white">
                                    <div class="flex justify-between items-center mb-2">
                                        <span class="text-xs text-slate-400 font-bold uppercase">Profit / Unit</span>
                                        <span class="font-bold text-emerald-400">+ Rp {{ (form.sellingPrice - totalHPP).toLocaleString() }}</span>
                                    </div>
                                     <div class="flex justify-between items-center">
                                        <span class="text-xs text-slate-400 font-bold uppercase">Margin</span>
                                        <span class="font-bold">{{ profitMargin.toFixed(1) }}%</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                </div>

            </div>
        </div>
    </div>
</template>

<style scoped>
.animate-fade-in {
    animation: fadeIn 0.3s ease-out;
}

@keyframes fadeIn {
    from { opacity: 0; transform: translateY(5px); }
    to { opacity: 1; transform: translateY(0); }
}
</style>
