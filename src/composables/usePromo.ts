import { ref, computed } from 'vue';
import type { Promo, PromoInput } from '@/types/promo';
import { apiJson } from '@/lib/apiFetch';

export function usePromo() {
    const promos = ref<Promo[]>([]);
    const loading = ref(false);

    const fetchPromos = async () => {
        loading.value = true;
        try {
            const response = await apiJson('/promos');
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
            const response = await apiJson('/promos', {
                method: 'POST',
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
            const response = await apiJson(`/promos/${id}`, {
                method: 'PUT',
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
            await apiJson(`/promos/${id}`, {
                method: 'DELETE'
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
