<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useProduct } from '@/composables/useProduct';
import { usePromo } from '@/composables/usePromo';
import { useInventory } from '@/composables/useInventory';
import type { Product } from '@/types/product';
import type { Promo } from '@/types/promo';
import { 
    ArrowLeft, 
    Edit, 
    Package, 
    DollarSign, 
    Layers, 
    TrendingUp,
    Tag,
    Calculator,
    CheckCircle,
    Info
} from 'lucide-vue-next';

const route = useRoute();
const router = useRouter();
const { products, fetchProducts } = useProduct();
const { materials, fetchMaterials } = useInventory();
const { activePromos, fetchPromos } = usePromo();

const loading = ref(true);
const product = ref<Product | null>(null);
const selectedPromoId = ref<string>('');

onMounted(async () => {
    await Promise.all([
        fetchProducts(),
        fetchMaterials(),
        fetchPromos()
    ]);
    
    const id = route.params.id as string;
    product.value = products.value.find(p => p.id === id) || null;
    loading.value = false;
});

// Helper to get material details
const getMaterial = (id: string) => materials.value.find(m => m.id === id);

// Financial Calculations
const materialCostTotal = computed(() => product.value?.baseCost || 0);
const laborCost = computed(() => product.value?.laborCost || 0);
const totalHPP = computed(() => materialCostTotal.value + laborCost.value);
const sellingPrice = computed(() => product.value?.sellingPrice || 0);

const baseProfit = computed(() => sellingPrice.value - totalHPP.value);
const baseMargin = computed(() => {
    if (sellingPrice.value <= 0) return 0;
    return (baseProfit.value / sellingPrice.value) * 100;
});

// Simulation Logic
const selectedPromo = computed(() => activePromos.value.find(p => p.id === selectedPromoId.value));

const discountAmount = computed(() => {
    if (!selectedPromo.value) return 0;
    
    // Check min order
    if (selectedPromo.value.minOrderAmount && sellingPrice.value < selectedPromo.value.minOrderAmount) {
        return 0;
    }

    if (selectedPromo.value.type === 'percentage') {
        return (sellingPrice.value * selectedPromo.value.value) / 100;
    } else {
        return selectedPromo.value.value;
    }
});

const netPrice = computed(() => Math.max(0, sellingPrice.value - discountAmount.value));
const netProfit = computed(() => netPrice.value - totalHPP.value);
const netMargin = computed(() => {
    if (netPrice.value <= 0) return 0;
    return (netProfit.value / netPrice.value) * 100;
});

const getStatusColor = (status: string) => {
    switch(status) {
        case 'active': return 'bg-green-100 text-green-700 border-green-200';
        case 'draft': return 'bg-gray-100 text-gray-600 border-gray-200';
        case 'archived': return 'bg-red-100 text-red-600 border-red-200';
        default: return 'bg-gray-100 text-gray-600 border-gray-200';
    }
};
</script>

<template>
    <div class="max-w-7xl mx-auto p-6 pb-20">
        <!-- Navigation -->
        <button @click="router.back()" class="flex items-center text-gray-500 hover:text-rose-600 mb-6 transition-colors font-medium">
            <ArrowLeft class="w-5 h-5 mr-2" /> Back to Products
        </button>

        <div v-if="loading" class="text-center py-20">
            <div class="animate-spin w-10 h-10 border-4 border-rose-500 border-t-transparent rounded-full mx-auto mb-4"></div>
            <p class="text-gray-500">Loading product details...</p>
        </div>

        <div v-else-if="!product" class="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-300">
            <Package class="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h2 class="text-xl font-bold text-gray-900">Product Not Found</h2>
            <p class="text-gray-500">The product you are looking for does not exist.</p>
        </div>

        <div v-else class="space-y-8 animate-fade-in">
            <!-- Header Section -->
            <div class="bg-white rounded-3xl p-8 border border-gray-100 shadow-xl relative overflow-hidden">
                 <div class="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-rose-50 to-transparent rounded-bl-full -z-0 opacity-50"></div>
                 
                 <div class="relative z-10 flex flex-col md:flex-row gap-8 items-start">
                     <!-- Image -->
                     <div class="w-full md:w-1/3 aspect-square rounded-2xl overflow-hidden shadow-lg border-2 border-white">
                         <img :src="product.images[0]" :alt="product.name" class="w-full h-full object-cover">
                     </div>

                     <!-- Info -->
                     <div class="flex-1 space-y-4">
                         <div class="flex items-start justify-between">
                             <div>
                                 <span class="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-2" :class="getStatusColor(product.status)">
                                     {{ product.status }}
                                 </span>
                                 <h1 class="text-3xl font-bold text-gray-900 mb-2">{{ product.name }}</h1>
                                 <p class="text-gray-500">{{ product.description }}</p>
                             </div>
                             <button @click="router.push('/products/create?edit=' + product.id)" class="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all">
                                 <Edit class="w-6 h-6" />
                             </button>
                         </div>

                         <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4">
                             <div class="bg-gray-50 p-4 rounded-xl">
                                 <p class="text-xs text-gray-500 uppercase font-bold mb-1">Category</p>
                                 <p class="font-semibold text-gray-900 capitalize">{{ product.category }}</p>
                             </div>
                             <div class="bg-gray-50 p-4 rounded-xl">
                                 <p class="text-xs text-gray-500 uppercase font-bold mb-1">Stock</p>
                                 <p class="font-semibold text-gray-900">{{ product.stock }} units</p>
                             </div>
                             <div class="bg-gray-50 p-4 rounded-xl col-span-2">
                                 <p class="text-xs text-gray-500 uppercase font-bold mb-1">Selling Price</p>
                                 <p class="font-bold text-xl text-rose-600">Rp {{ product.sellingPrice.toLocaleString() }}</p>
                             </div>
                         </div>
                     </div>
                 </div>
            </div>

            <!-- Main Content Grid -->
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                <!-- Left Column: Breakdown -->
                <div class="lg:col-span-2 space-y-8">
                    <!-- HPP Breakdown -->
                    <div class="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
                        <div class="px-8 py-6 border-b border-gray-100 flex items-center gap-3">
                            <div class="p-2 bg-blue-100 rounded-lg text-blue-600">
                                <Layers class="w-5 h-5" />
                            </div>
                            <h2 class="text-lg font-bold text-gray-900">Cost Breakdown (HPP)</h2>
                        </div>
                        
                        <div class="p-8 space-y-6">
                            <!-- Materials List -->
                            <div class="space-y-4">
                                <h3 class="text-sm font-bold text-gray-900 uppercase">1. Raw Materials</h3>
                                <div class="bg-gray-50 rounded-xl p-4 space-y-3">
                                    <div v-for="(item, idx) in product.recipe" :key="idx" class="flex justify-between items-center text-sm group">
                                        <div class="flex items-center gap-3">
                                            <div class="w-8 h-8 rounded bg-white flex items-center justify-center border text-xs font-bold text-gray-500">
                                                {{ item.quantity }}x
                                            </div>
                                            <div>
                                                <p class="font-medium text-gray-900">{{ getMaterial(item.materialId)?.name || 'Unknown Material' }}</p>
                                                <p class="text-xs text-gray-500">@ Rp {{ getMaterial(item.materialId)?.pricePerUnit.toLocaleString() }}</p>
                                            </div>
                                        </div>
                                        <span class="font-semibold text-gray-700">
                                            Rp {{ ((getMaterial(item.materialId)?.pricePerUnit || 0) * item.quantity).toLocaleString() }}
                                        </span>
                                    </div>
                                    <div class="pt-3 mt-3 border-t border-gray-200 flex justify-between items-center font-bold">
                                        <span class="text-gray-600">Subtotal Materials</span>
                                        <span class="text-gray-900">Rp {{ materialCostTotal.toLocaleString() }}</span>
                                    </div>
                                </div>
                            </div>

                            <!-- Labor Cost -->
                            <div class="space-y-4">
                                <h3 class="text-sm font-bold text-gray-900 uppercase">2. Labor & Services</h3>
                                <div class="bg-gray-50 rounded-xl p-4 flex justify-between items-center">
                                     <span class="text-sm font-medium text-gray-700">Assembly / Arrangement Fee</span>
                                     <span class="font-bold text-gray-900">Rp {{ laborCost.toLocaleString() }}</span>
                                </div>
                            </div>
                            
                            <!-- Total HPP -->
                            <div class="bg-slate-900 text-white p-6 rounded-2xl flex justify-between items-center shadow-lg">
                                <div>
                                    <p class="text-slate-400 text-xs font-bold uppercase mb-1">Total HPP (Modal)</p>
                                    <p class="text-2xl font-bold">Rp {{ totalHPP.toLocaleString() }}</p>
                                </div>
                                <div class="text-right">
                                    <p class="text-slate-400 text-xs font-bold uppercase mb-1">Base Profit</p>
                                    <p class="text-xl font-bold text-emerald-400">+ Rp {{ baseProfit.toLocaleString() }}</p>
                                    <p class="text-xs text-emerald-500 font-bold bg-emerald-500/10 px-2 py-0.5 rounded inline-block mt-1">
                                        {{ baseMargin.toFixed(1) }}% Margin
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Right Column: Simulation -->
                <div class="space-y-8">
                    <!-- Pricing Simulation -->
                    <div class="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden sticky top-24">
                        <div class="px-6 py-5 border-b border-gray-100 flex items-center gap-3 bg-gradient-to-r from-rose-50 to-white">
                            <div class="p-2 bg-rose-100 rounded-lg text-rose-600">
                                <Calculator class="w-5 h-5" />
                            </div>
                            <h2 class="text-lg font-bold text-gray-900">Profit Simulator</h2>
                        </div>

                        <div class="p-6 space-y-6">
                            <div class="bg-amber-50 border border-amber-100 rounded-xl p-4 flex gap-3 text-amber-800 text-xs">
                                <Info class="w-5 h-5 shrink-0" />
                                <p>Simulate how promos affect your profit margin. This does not change the actual product price.</p>
                            </div>

                            <div>
                                <label class="block text-xs font-bold text-gray-500 uppercase mb-2">Apply Global Promo</label>
                                <div class="relative">
                                    <Tag class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                    <select v-model="selectedPromoId" class="w-full pl-9 pr-4 py-3 border rounded-xl focus:border-rose-500 outline-none appearance-none bg-white text-sm cursor-pointer">
                                        <option value="">No Promo Applied</option>
                                        <option v-for="promo in activePromos" :key="promo.id" :value="promo.id">
                                            {{ promo.name }} ({{ promo.code }}) 
                                            - {{ promo.type === 'percentage' ? promo.value + '%' : 'Rp ' + promo.value / 1000 + 'k' }}
                                        </option>
                                    </select>
                                </div>
                            </div>

                            <div v-if="selectedPromo" class="space-y-4 pt-4 border-t border-dashed border-gray-200">
                                <div class="flex justify-between items-center text-sm">
                                    <span class="text-gray-500">Normal Price</span>
                                    <span class="font-medium">Rp {{ sellingPrice.toLocaleString() }}</span>
                                </div>
                                <div class="flex justify-between items-center text-sm text-rose-600">
                                    <span class="flex items-center gap-1"><Tag class="w-3 h-3" /> Discount</span>
                                    <span class="font-bold">- Rp {{ discountAmount.toLocaleString() }}</span>
                                </div>
                                <div class="flex justify-between items-center text-lg font-bold pt-2 border-t border-gray-100">
                                    <span class="text-gray-900">Net Selling Price</span>
                                    <span class="text-gray-900">Rp {{ netPrice.toLocaleString() }}</span>
                                </div>
                            </div>

                            <!-- Result Card -->
                            <div class="bg-gray-900 text-white rounded-xl p-5 space-y-4">
                                <div>
                                    <p class="text-xs text-gray-400 font-bold uppercase">Net Profit (After HPP)</p>
                                    <div class="flex items-end justify-between mt-1">
                                        <p class="text-2xl font-bold" :class="netProfit > 0 ? 'text-white' : 'text-red-400'">
                                            Rp {{ netProfit.toLocaleString() }}
                                        </p>
                                    </div>
                                </div>

                                <div class="flex items-center gap-2">
                                     <div 
                                        class="h-2 flex-1 bg-gray-700 rounded-full overflow-hidden"
                                     >
                                        <div 
                                            class="h-full rounded-full transition-all duration-500"
                                            :class="netMargin > 30 ? 'bg-emerald-500' : netMargin > 15 ? 'bg-amber-500' : 'bg-red-500'"
                                            :style="{ width: Math.max(0, Math.min(100, netMargin)) + '%' }"
                                        ></div>
                                     </div>
                                     <span class="text-sm font-bold w-16 text-right">{{ netMargin.toFixed(1) }}%</span>
                                </div>

                                 <p class="text-xs text-gray-500 text-center">
                                    Target Margin: > 30%
                                </p>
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
    animation: fadeIn 0.5s ease-out;
}

@keyframes fadeIn {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
}
</style>
