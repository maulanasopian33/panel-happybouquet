import { ref } from 'vue';
import type { Category, CategoryInput } from '@/types/category';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export function useCategory() {
    const categories = ref<Category[]>([]);
    const loading = ref(false);

    const getHeaders = () => {
        const token = localStorage.getItem('token');
        const headers: Record<string, string> = {
            'Content-Type': 'application/json'
        };
        if (token) headers['Authorization'] = `Bearer ${token}`;
        return headers;
    };

    const fetchCategories = async () => {
        loading.value = true;
        try {
            const response = await fetch(`${API_URL}/categories`, {
                headers: getHeaders()
            });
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
            const response = await fetch(`${API_URL}/categories`, {
                method: 'POST',
                headers: getHeaders(),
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
            const response = await fetch(`${API_URL}/categories/${id}`, {
                method: 'PUT',
                headers: getHeaders(),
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
            await fetch(`${API_URL}/categories/${id}`, {
                method: 'DELETE',
                headers: getHeaders()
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
