<script setup lang="ts">
import SeoEditor from '@/components/SeoEditor.vue'
import { ref, onMounted, computed } from 'vue';
import { useCategory } from '@/composables/useCategory';
import type { Category } from '@/types/category';
import { 
    LayoutGrid, 
    Plus, 
    Search, 
    Edit2, 
    Trash2,
    Flower,
    Banknote,
    Cookie,
    Gift,
    Package
} from 'lucide-vue-next';

const { categories, loading, error, fetchCategories, addCategory, updateCategory, deleteCategory } = useCategory();

const searchQuery = ref('');
const showModal = ref(false);
const isEditing = ref(false);
const selectedCategoryId = ref<number | null>(null);
const saving = ref(false);
const deletingId = ref<number | null>(null);
const form = ref({
    name: '',
    icon: 'Flower'
});

const icons = [
    { name: 'Flower', component: Flower },
    { name: 'Banknote', component: Banknote },
    { name: 'Cookie', component: Cookie },
    { name: 'Gift', component: Gift },
    { name: 'Package', component: Package }
];

onMounted(() => {
    fetchCategories();
});

const filteredCategories = computed(() => {
    return categories.value.filter(c => 
        c.name.toLowerCase().includes(searchQuery.value.toLowerCase())
    );
});

const openCreateModal = () => {
    isEditing.value = false;
    selectedCategoryId.value = null;
    form.value = { name: '', icon: 'Flower' };
    showModal.value = true;
};

const openEditModal = (category: Category) => {
    isEditing.value = true;
    selectedCategoryId.value = category.id;
    form.value = { 
        name: category.name, 
        icon: category.icon || 'Flower' 
    };
    showModal.value = true;
};

const handleSave = async () => {
    saving.value = true;
    try {
        if (isEditing.value && selectedCategoryId.value) {
            await updateCategory(selectedCategoryId.value, form.value);
        } else {
            await addCategory(form.value);
        }
        showModal.value = false;
    } catch (err: any) {
        alert(err.message || 'Failed to save category');
    } finally {
        saving.value = false;
    }
};

const handleDelete = async (id: number) => {
    if (confirm('Are you sure you want to delete this category? All products in this category will be unassigned.')) {
        deletingId.value = id;
        try {
            await deleteCategory(id);
        } catch (err: any) {
            alert(err.message || 'Failed to delete category');
        } finally {
            deletingId.value = null;
        }
    }
};

const getIconComponent = (iconName: string) => {
    return icons.find(i => i.name === iconName)?.component || Package;
};
</script>

<template>
    <div class="p-6 max-w-7xl mx-auto pb-20">
        <!-- Header -->
        <div class="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
            <div>
                <h1 class="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <LayoutGrid class="w-6 h-6 text-rose-600" />
                    Product Categories
                </h1>
                <p class="text-gray-500 mt-1">Organize your products into meaningful categories.</p>
            </div>
            <button 
                @click="openCreateModal"
                :disabled="loading"
                class="bg-rose-600 hover:bg-rose-700 text-white px-5 py-2.5 rounded-xl font-bold shadow-lg shadow-rose-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
                <Plus class="w-5 h-5" />
                New Category
            </button>
        </div>

        <!-- Filters -->
        <div class="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 mb-6 flex flex-col md:flex-row gap-4">
            <div class="relative flex-1">
                <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input 
                    v-model="searchQuery" 
                    type="text" 
                    placeholder="Search by category name..." 
                    class="w-full pl-10 pr-4 py-2 border rounded-xl focus:border-rose-500 outline-none"
                >
            </div>
        </div>

        <!-- List -->
        <div v-if="loading" class="py-12 text-center text-gray-500">
            <div class="animate-spin w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full mx-auto mb-2"></div>
            Loading categories...
        </div>

        <div v-else-if="filteredCategories.length === 0" class="bg-white rounded-2xl border border-dashed border-gray-300 p-12 text-center">
            <div class="w-16 h-16 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <LayoutGrid class="w-8 h-8 text-rose-300" />
            </div>
            <h3 class="text-lg font-bold text-gray-900 mb-1">No Categories Found</h3>
            <p class="text-gray-500 mb-6">Create categories to help customers find products easily!</p>
            <button 
                @click="openCreateModal"
                class="text-rose-600 font-bold hover:underline"
            >
                Create New Category
            </button>
        </div>

        <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div 
                v-for="category in filteredCategories" 
                :key="category.id"
                class="group bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-all relative overflow-hidden flex flex-col items-center text-center"
            >
                <div class="w-16 h-16 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-600 mb-4 group-hover:scale-110 transition-transform">
                    <component :is="getIconComponent(category.icon || 'Flower')" class="w-8 h-8" />
                </div>
                
                <h3 class="font-bold text-gray-900 text-lg mb-4">{{ category.name }}</h3>
                
                <div class="flex gap-2 w-full mt-auto">
                    <button 
                        @click="openEditModal(category)"
                        class="flex-1 py-2 bg-gray-50 hover:bg-rose-50 text-gray-600 hover:text-rose-600 rounded-xl font-bold text-sm transition-colors flex items-center justify-center gap-2"
                    >
                        <Edit2 class="w-4 h-4" /> Edit
                    </button>
                    <button 
                        @click="handleDelete(category.id)"
                        :disabled="deletingId === category.id"
                        class="p-2 bg-gray-50 hover:bg-red-50 text-gray-400 hover:text-red-600 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                    >
                        <div v-if="deletingId === category.id" class="animate-spin w-4 h-4 border-2 border-red-500 border-t-transparent rounded-full"></div>
                        <Trash2 v-else class="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>

        <!-- simple Modal -->
        <div v-if="showModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div class="bg-white rounded-3xl w-full max-w-md max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
                <h2 class="text-xl font-bold text-gray-900 mb-6">
                    {{ isEditing ? 'Edit Category' : 'New Category' }}
                </h2>
                
                <div class="space-y-4">
                    <SeoEditor v-if="isEditing && selectedCategoryId" scope="category" :target="selectedCategoryId" :fallback="form.name" />
                    <div>
                        <label class="block text-sm font-bold text-gray-700 mb-1">Category Name</label>
                        <input 
                            v-model="form.name"
                            type="text"
                            placeholder="e.g. Buket Bunga"
                            class="w-full px-4 py-2 border rounded-xl focus:border-rose-500 outline-none"
                        >
                    </div>
                    
                    <div>
                        <label class="block text-sm font-bold text-gray-700 mb-2">Select Icon</label>
                        <div class="grid grid-cols-5 gap-2">
                            <button 
                                v-for="icon in icons"
                                :key="icon.name"
                                @click="form.icon = icon.name"
                                :class="form.icon === icon.name ? 'bg-rose-600 text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'"
                                class="aspect-square rounded-xl flex items-center justify-center transition-all"
                            >
                                <component :is="icon.component" class="w-6 h-6" />
                            </button>
                        </div>
                    </div>
                </div>
                
                <div class="flex gap-3 mt-8">
                    <button 
                        @click="showModal = false"
                        class="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-600 font-bold rounded-xl transition-colors"
                    >
                        Cancel
                    </button>
                    <button 
                        @click="handleSave"
                        :disabled="saving || !form.name.trim()"
                        class="flex-1 py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-lg shadow-rose-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        <div v-if="saving" class="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                        {{ saving ? 'Saving...' : 'Save Category' }}
                    </button>
                </div>
            </div>
        </div>
    </div>
</template>
