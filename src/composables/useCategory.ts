import { ref } from 'vue';
import type { Category, CategoryInput } from '@/types/category';
import { apiJson } from '@/lib/apiFetch';

export function useCategory() {
    const categories = ref<Category[]>([]);
    const loading = ref(false);

    const fetchCategories = async () => {
        loading.value = true;
        try {
            const response = await apiJson('/categories');
            const data = await response.json();
            if (data.status) {
                categories.value = data.data;
            }
        } catch (error) {
            console.error('Failed fetching categories', error);
        } finally {
            loading.value = false;
        }
    };

    const addCategory = async (input: CategoryInput) => {
        loading.value = true;
        try {
            const response = await apiJson('/categories', {
                method: 'POST',
                body: JSON.stringify(input)
            });
            const data = await response.json();
            if (!data.status) throw new Error(data.message);

            await fetchCategories();
            return data.data;
        } catch (error) {
            console.error('Failed creating category', error);
            throw error;
        } finally {
            loading.value = false;
        }
    };

    const updateCategory = async (id: number, updates: Partial<CategoryInput>) => {
        loading.value = true;
        try {
            const response = await apiJson(`/categories/${id}`, {
                method: 'PUT',
                body: JSON.stringify(updates)
            });
            const data = await response.json();
            if (!data.status) throw new Error(data.message);

            await fetchCategories();
        } catch (error) {
            console.error('Failed updating category', error);
        } finally {
            loading.value = false;
        }
    };

    const deleteCategory = async (id: number) => {
        loading.value = true;
        try {
            await apiJson(`/categories/${id}`, {
                method: 'DELETE'
            });
            await fetchCategories();
        } catch (error) {
            console.error('Failed deleting category', error);
        } finally {
            loading.value = false;
        }
    };

    return {
        categories,
        loading,
        fetchCategories,
        addCategory,
        updateCategory,
        deleteCategory
    };
}
