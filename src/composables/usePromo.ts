import { ref, computed } from 'vue';
import type { Promo, PromoInput } from '@/types/promo';
import { apiJson } from '@/lib/apiFetch';

export function usePromo() {
    const promos = ref<Promo[]>([]);
    const loading = ref(false);
    const error = ref<string | null>(null);

    const fetchPromos = async () => {
        loading.value = true;
        error.value = null;
        try {
            const response = await apiJson('/promos');
            const data = await response.json();
            if (data.status) {
                promos.value = data.data;
            }
        } catch (err) {
            console.error('Failed fetching promos', err);
            error.value = 'Gagal memuat promo';
        } finally {
            loading.value = false;
        }
    };

    const addPromo = async (input: PromoInput) => {
        loading.value = true;
        error.value = null;
        try {
            const response = await apiJson('/promos', {
                method: 'POST',
                body: JSON.stringify(input)
            });
            const data = await response.json();
            if (!data.status) throw new Error(data.message);

            await fetchPromos();
            return data.data;
        } catch (err: any) {
            console.error('Failed creating promo', err);
            error.value = err.message || 'Gagal membuat promo';
            throw err;
        } finally {
            loading.value = false;
        }
    };

    const updatePromo = async (id: string, updates: Partial<PromoInput>) => {
        loading.value = true;
        error.value = null;
        try {
            const response = await apiJson(`/promos/${id}`, {
                method: 'PUT',
                body: JSON.stringify(updates)
            });
            const data = await response.json();
            if (!data.status) throw new Error(data.message);

            await fetchPromos();
        } catch (err: any) {
            console.error('Failed updating promo', err);
            error.value = err.message || 'Gagal mengupdate promo';
            throw err;
        } finally {
            loading.value = false;
        }
    };

    const deletePromo = async (id: string) => {
        loading.value = true;
        error.value = null;
        try {
            await apiJson(`/promos/${id}`, {
                method: 'DELETE'
            });
            await fetchPromos();
        } catch (err: any) {
            console.error('Failed deleting promo', err);
            error.value = err.message || 'Gagal menghapus promo';
            throw err;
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
        error,
        fetchPromos,
        addPromo,
        updatePromo,
        deletePromo
    };
}
