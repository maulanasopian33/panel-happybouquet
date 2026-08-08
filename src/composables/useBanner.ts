import { ref } from 'vue';
import type { HeroBanner } from '@/types/banner';
import { apiFetch, apiJson } from '@/lib/apiFetch';

export function useBanner() {
    const banners = ref<HeroBanner[]>([]);
    const loading = ref(false);

    const fetchBanners = async () => {
        loading.value = true;
        try {
            const response = await apiJson('/banners');
            const data = await response.json();
            if (data.status) {
                banners.value = data.data;
            }
        } catch (error) {
            console.error('Failed fetching banners', error);
        } finally {
            loading.value = false;
        }
    };

    const addBanner = async (formData: FormData) => {
        loading.value = true;
        try {
            const response = await apiFetch('/banners', {
                method: 'POST',
                body: formData
            });
            const data = await response.json();
            if (!data.status) throw new Error(data.message);

            await fetchBanners();
            return data.data;
        } catch (error) {
            console.error('Failed creating banner', error);
            throw error;
        } finally {
            loading.value = false;
        }
    };

    const updateBanner = async (id: number, formData: FormData) => {
        loading.value = true;
        try {
            const response = await apiFetch(`/banners/${id}`, {
                method: 'PUT',
                body: formData
            });
            const data = await response.json();
            if (!data.status) throw new Error(data.message);

            await fetchBanners();
        } catch (error) {
            console.error('Failed updating banner', error);
        } finally {
            loading.value = false;
        }
    };

    const deleteBanner = async (id: number) => {
        loading.value = true;
        try {
            await apiJson(`/banners/${id}`, {
                method: 'DELETE'
            });
            await fetchBanners();
        } catch (error) {
            console.error('Failed deleting banner', error);
        } finally {
            loading.value = false;
        }
    };

    return {
        banners,
        loading,
        fetchBanners,
        addBanner,
        updateBanner,
        deleteBanner
    };
}
