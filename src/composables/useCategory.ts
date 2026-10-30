import { ref } from 'vue';
import type { Category, CategoryInput } from '@/types/category';
import { apiJson } from '@/lib/apiFetch';

export function useCategory() {
    const categories = ref<Category[]>([]);
    const loading = ref(false);
    const error = ref<string | null>(null);

    const fetchCategories = async () => {
        loading.value = true;
        error.value = null;
        try {
            const response = await apiJson('/categories');
            const data = await response.json();
            if (data.status) {
                categories.value = data.data;
            }
        } catch (err) {
            console.error('Failed fetching categories', err);
            error.value = 'Gagal memuat kategori';
        } finally {
            loading.value = false;
        }
    };

    const addCategory = async (input: CategoryInput) => {
        loading.value = true;
        error.value = null;
        try {
            const response = await apiJson('/categories', {
                method: 'POST',
                body: JSON.stringify(input)
            });
            const data = await response.json();
            if (!data.status) throw new Error(data.message);

            await fetchCategories();
            return data.data;
        } catch (err: any) {
            console.error('Failed creating category', err);
            error.value = err.message || 'Gagal membuat kategori';
            throw err;
        } finally {
            loading.value = false;
        }
    };

    const updateCategory = async (id: number, updates: Partial<CategoryInput>) => {
        loading.value = true;
        error.value = null;
        try {
            const response = await apiJson(`/categories/${id}`, {
                method: 'PUT',
                body: JSON.stringify(updates)
            });
            const data = await response.json();
            if (!data.status) throw new Error(data.message);

            await fetchCategories();
        } catch (err: any) {
            console.error('Failed updating category', err);
            error.value = err.message || 'Gagal mengupdate kategori';
            throw err;
        } finally {
            loading.value = false;
        }
    };

    const deleteCategory = async (id: number) => {
        loading.value = true;
        error.value = null;
        try {
            await apiJson(`/categories/${id}`, {
                method: 'DELETE'
            });
            await fetchCategories();
        } catch (err: any) {
            console.error('Failed deleting category', err);
            error.value = err.message || 'Gagal menghapus kategori';
            throw err;
        } finally {
            loading.value = false;
        }
    };

    return {
        categories,
        loading,
        error,
        fetchCategories,
        addCategory,
        updateCategory,
        deleteCategory
    };
}
