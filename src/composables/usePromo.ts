import { ref, computed } from 'vue';
import type { Promo, PromoInput } from '@/types/promo';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export function usePromo() {
    const promos = ref<Promo[]>([]);
    const loading = ref(false);

    const getHeaders = () => {
        const token = localStorage.getItem('token');
        const headers: Record<string, string> = {
            'Content-Type': 'application/json'
        };
        if (token) headers['Authorization'] = `Bearer ${token}`;
        return headers;
    };

    const fetchPromos = async () => {
        loading.value = true;
        try {
            const response = await fetch(`${API_URL}/promos`, {
                headers: getHeaders()
            });
            const data = await response.json();
            if (data.status) {
                promos.value = data.data;
            }
        } catch (error) {
            console.error('Failed fetching promos', error);
        } finally {
            loading.value = false;
        }
    };

    const addPromo = async (input: PromoInput) => {
        loading.value = true;
        try {
            const response = await fetch(`${API_URL}/promos`, {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(input)
            });
            const data = await response.json();
            if (!data.status) throw new Error(data.message);
            
            await fetchPromos();
            return data.data;
        } catch (error) {
            console.error('Failed creating promo', error);
            throw error;
        } finally {
            loading.value = false;
        }
    };

    const updatePromo = async (id: string, updates: Partial<PromoInput>) => {
        loading.value = true;
        try {
            const response = await fetch(`${API_URL}/promos/${id}`, {
                method: 'PUT',
                headers: getHeaders(),
                body: JSON.stringify(updates)
            });
            const data = await response.json();
            if (!data.status) throw new Error(data.message);
            
            await fetchPromos();
        } catch (error) {
            console.error('Failed updating promo', error);
        } finally {
            loading.value = false;
        }
    };

    const deletePromo = async (id: string) => {
        loading.value = true;
        try {
            await fetch(`${API_URL}/promos/${id}`, {
                method: 'DELETE',
                headers: getHeaders()
            });
            await fetchPromos();
        } catch (error) {
            console.error('Failed deleting promo', error);
        } finally {
            loading.value = false;
        }
    };

    const activePromos = computed(() => {
        return promos.value.filter(p => p.status === 'active');
    });

    return {
        promos,
        activePromos,
        loading,
        fetchPromos,
        addPromo,
        updatePromo,
        deletePromo
    };
}
