import { ref } from 'vue';
import type { HeroBanner } from '@/types/banner';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export function useBanner() {
    const banners = ref<HeroBanner[]>([]);
    const loading = ref(false);

    const getHeaders = () => {
        const token = localStorage.getItem('token');
        const headers: Record<string, string> = {
            'Content-Type': 'application/json'
        };
        if (token) headers['Authorization'] = `Bearer ${token}`;
        return headers;
    };

    const fetchBanners = async () => {
        loading.value = true;
        try {
            const response = await fetch(`${API_URL}/banners`, {
                headers: getHeaders()
            });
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
            const token = localStorage.getItem('token');
            const headers: any = {};
            if (token) headers['Authorization'] = `Bearer ${token}`;

            const response = await fetch(`${API_URL}/banners`, {
                method: 'POST',
                headers,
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
            const token = localStorage.getItem('token');
            const headers: any = {};
            if (token) headers['Authorization'] = `Bearer ${token}`;

            const response = await fetch(`${API_URL}/banners/${id}`, {
                method: 'PUT',
                headers,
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
            await fetch(`${API_URL}/banners/${id}`, {
                method: 'DELETE',
                headers: getHeaders()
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
