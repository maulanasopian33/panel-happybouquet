<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { usePromo } from '@/composables/usePromo';
import type { Promo } from '@/types/promo';
import PromoModal from '@/components/promo/PromoModal.vue';
import { 
    Tag, 
    Plus, 
    Search, 
    MoreVertical, 
    Edit2, 
    Trash2, 
    Clock, 
    Calendar,
    Percent,
    DollarSign
} from 'lucide-vue-next';

const { promos, loading, error, fetchPromos, addPromo, updatePromo, deletePromo } = usePromo();

const searchQuery = ref('');
const showModal = ref(false);
const selectedPromo = ref<Promo | null>(null);
const saving = ref(false);
const deletingId = ref<string | null>(null);

onMounted(() => {
    fetchPromos();
});

const filteredPromos = computed(() => {
    return promos.value.filter(p => 
        p.name.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
        p.code.toLowerCase().includes(searchQuery.value.toLowerCase())
    );
});

const openCreateModal = () => {
    selectedPromo.value = null;
    showModal.value = true;
};

const openEditModal = (promo: Promo) => {
    selectedPromo.value = promo;
    showModal.value = true;
};

const handleSave = async (promoData: any) => {
    saving.value = true;
    try {
        if (selectedPromo.value) {
            await updatePromo(selectedPromo.value.id, promoData);
        } else {
            await addPromo(promoData);
        }
    } catch (err: any) {
        alert(err.message || 'Gagal menyimpan promo');
    } finally {
        saving.value = false;
    }
};

const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this promo?')) {
        deletingId.value = id;
        try {
            await deletePromo(id);
        } catch (err: any) {
            alert(err.message || 'Gagal menghapus promo');
        } finally {
            deletingId.value = null;
        }
    }
};

const getStatusColor = (status: string) => {
    switch(status) {
        case 'active': return 'bg-green-100 text-green-700 border-green-200';
        case 'scheduled': return 'bg-blue-100 text-blue-700 border-blue-200';
        case 'expired': return 'bg-gray-100 text-gray-500 border-gray-200';
        default: return 'bg-gray-100 text-gray-600 border-gray-200';
    }
};
</script>

<template>
    <div class="p-6 max-w-7xl mx-auto pb-20">
        <!-- Header -->
        <div class="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
            <div>
                <h1 class="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <Tag class="w-6 h-6 text-rose-600" />
                    Promo & Discounts
                </h1>
                <p class="text-gray-500 mt-1">Manage your vouchers and discount programs globally.</p>
            </div>
            <button 
                @click="openCreateModal"
                :disabled="loading"
                class="bg-rose-600 hover:bg-rose-700 text-white px-5 py-2.5 rounded-xl font-bold shadow-lg shadow-rose-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
                <Plus class="w-5 h-5" />
                New Promo
            </button>
        </div>

        <!-- Filters -->
        <div class="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 mb-6 flex flex-col md:flex-row gap-4">
            <div class="relative flex-1">
                <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input 
                    v-model="searchQuery" 
                    type="text" 
                    placeholder="Search by promo name or code..." 
                    class="w-full pl-10 pr-4 py-2 border rounded-xl focus:border-rose-500 outline-none"
                >
            </div>
        </div>

        <!-- List -->
        <div v-if="loading" class="py-12 text-center text-gray-500">
            <div class="animate-spin w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full mx-auto mb-2"></div>
            Loading promos...
        </div>

        <div v-else-if="filteredPromos.length === 0" class="bg-white rounded-2xl border border-dashed border-gray-300 p-12 text-center">
            <div class="w-16 h-16 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <Tag class="w-8 h-8 text-rose-300" />
            </div>
            <h3 class="text-lg font-bold text-gray-900 mb-1">No Promos Found</h3>
            <p class="text-gray-500 mb-6">Create your first voucher to boost sales!</p>
            <button 
                @click="openCreateModal"
                class="text-rose-600 font-bold hover:underline"
            >
                Create New Promo
            </button>
        </div>

        <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div 
                v-for="promo in filteredPromos" 
                :key="promo.id"
                class="group bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-all relative overflow-hidden"
            >
                <!-- Decorative Circle -->
                <div class="absolute -right-6 -top-6 w-24 h-24 bg-rose-50 rounded-full group-hover:bg-rose-100 transition-colors"></div>

                <div class="relative z-10">
                    <div class="flex justify-between items-start mb-4">
                        <div class="flex items-center gap-3">
                            <div class="w-12 h-12 rounded-xl bg-orange-50 flex items-center justify-center text-orange-600 shadow-sm">
                                <Percent v-if="promo.type === 'percentage'" class="w-6 h-6" />
                                <DollarSign v-else class="w-6 h-6" />
                            </div>
                            <div>
                                <h3 class="font-bold text-gray-900">{{ promo.name }}</h3>
                                <div class="flex items-center gap-2 mt-1">
                                    <span class="text-xs font-mono bg-gray-100 px-2 py-0.5 rounded text-gray-600 border border-gray-200">
                                        {{ promo.code }}
                                    </span>
                                    <span 
                                        :class="getStatusColor(promo.status)"
                                        class="px-2 py-0.5 rounded-full text-xs font-bold border"
                                    >
                                        {{ promo.status }}
                                    </span>
                                </div>
                            </div>
                        </div>
                        <div class="flex gap-1">
                            <button @click="openEditModal(promo)" class="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors">
                                <Edit2 class="w-4 h-4" />
                            </button>
                            <button @click="handleDelete(promo.id)" :disabled="deletingId === promo.id" class="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center">
                                <div v-if="deletingId === promo.id" class="animate-spin w-4 h-4 border-2 border-red-500 border-t-transparent rounded-full"></div>
                                <Trash2 v-else class="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    <div class="space-y-3">
                        <div class="flex items-center justify-between text-sm">
                            <span class="text-gray-500">Value</span>
                            <span class="font-bold text-gray-900">
                                {{ promo.type === 'percentage' ? `${promo.value}%` : `Rp ${promo.value.toLocaleString()}` }} Off
                            </span>
                        </div>
                        <div class="flex items-center justify-between text-sm">
                            <span class="text-gray-500">Min. Order</span>
                            <span class="font-medium text-gray-700">
                                {{ promo.minOrderAmount ? `Rp ${promo.minOrderAmount.toLocaleString()}` : '-' }}
                            </span>
                        </div>
                        <div class="flex items-center justify-between text-sm">
                            <span class="text-gray-500 flex items-center gap-1">
                                <Calendar class="w-3.5 h-3.5" /> Period
                            </span>
                            <span class="text-xs text-gray-600">
                                {{ new Date(promo.startDate).toLocaleDateString() }} - {{ new Date(promo.endDate).toLocaleDateString() }}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- Modal -->
        <PromoModal 
            v-model="showModal" 
            :promoToEdit="selectedPromo"
            @save="handleSave"
        />
    </div>
</template>
