import { ref } from 'vue';
import type { HeroBanner } from '@/types/banner';
import { apiFetch, apiJson } from '@/lib/apiFetch';

export function useBanner() {
    const banners = ref<HeroBanner[]>([]);
    const loading = ref(false);
    const error = ref<string | null>(null);

    const fetchBanners = async () => {
        loading.value = true;
        error.value = null;
        try {
            const response = await apiJson('/banners');
            const data = await response.json();
            if (data.status) {
                banners.value = data.data;
            }
        } catch (err) {
            console.error('Failed fetching banners', err);
            error.value = 'Gagal memuat banner';
        } finally {
            loading.value = false;
        }
    };

    const addBanner = async (formData: FormData) => {
        loading.value = true;
        error.value = null;
        try {
            const response = await apiFetch('/banners', {
                method: 'POST',
                body: formData
            });
            const data = await response.json();
            if (!data.status) throw new Error(data.message);

            await fetchBanners();
            return data.data;
        } catch (err: any) {
            console.error('Failed creating banner', err);
            error.value = err.message || 'Gagal membuat banner';
            throw err;
        } finally {
            loading.value = false;
        }
    };

    const updateBanner = async (id: number, formData: FormData) => {
        loading.value = true;
        error.value = null;
        try {
            const response = await apiFetch(`/banners/${id}`, {
                method: 'PUT',
                body: formData
            });
            const data = await response.json();
            if (!data.status) throw new Error(data.message);

            await fetchBanners();
        } catch (err: any) {
            console.error('Failed updating banner', err);
            error.value = err.message || 'Gagal mengupdate banner';
            throw err;
        } finally {
            loading.value = false;
        }
    };

    const deleteBanner = async (id: number) => {
        loading.value = true;
        error.value = null;
        try {
            const response = await apiJson(`/banners/${id}`, {
                method: 'DELETE'
            });
            const data = await response.json();
            if (!data.status) throw new Error(data.message);
            await fetchBanners();
        } catch (err: any) {
            console.error('Failed deleting banner', err);
            error.value = err.message || 'Gagal menghapus banner';
            throw err;
        } finally {
            loading.value = false;
        }
    };

    return {
        banners,
        loading,
        error,
        fetchBanners,
        addBanner,
        updateBanner,
        deleteBanner
    };
}
