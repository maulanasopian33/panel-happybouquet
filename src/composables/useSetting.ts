import { ref } from 'vue';
import { apiJson } from '@/lib/apiFetch';

// Kontrak field sama dengan storefront (hb/composables/useStoreSettings.ts)
export interface StoreSettings {
  brand_name: string;
  whatsapp_number: string;
  email: string;
  address: string;
  hours: string;
  instagram_url: string;
  tiktok_url: string;
  shopee_url: string;
  tiktok_shop_url: string;
}

export function useSetting() {
  const settings = ref<Partial<StoreSettings>>({});
  const loading = ref(false);
  const saving = ref(false);
  const error = ref<string | null>(null);

  const fetchSettings = async () => {
    loading.value = true;
    error.value = null;
    try {
      const response = await apiJson('/settings');
      const data = await response.json();
      if (data.status) {
        settings.value = data.data || {};
      } else {
        throw new Error(data.message);
      }
    } catch (err: any) {
      console.error('Failed fetching store settings', err);
      error.value = 'Gagal memuat pengaturan toko';
    } finally {
      loading.value = false;
    }
  };

  const saveSettings = async (payload: Partial<StoreSettings>) => {
    saving.value = true;
    error.value = null;
    try {
      const response = await apiJson('/settings', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!data.status) throw new Error(data.message || 'Gagal menyimpan pengaturan');
      settings.value = data.data || settings.value;
      return data.data;
    } catch (err: any) {
      console.error('Failed saving store settings', err);
      error.value = err.message || 'Gagal menyimpan pengaturan toko';
      throw err;
    } finally {
      saving.value = false;
    }
  };

  return { settings, loading, saving, error, fetchSettings, saveSettings };
}
