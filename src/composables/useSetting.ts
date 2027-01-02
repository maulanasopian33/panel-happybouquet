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
  // SEO & Webmaster Settings (CR-0006)
  seo_title_pattern?: string;
  seo_profile?: string;
  seo_merchant?: string;
  seo_training?: string;
  seo_meta_title?: string;
  seo_meta_description?: string;
  seo_meta_keywords?: string;
  seo_canonical_url?: string;
  seo_og_image?: string;
  seo_google_verification?: string;
  seo_bing_verification?: string;
  seo_robots_directive?: string;
  seo_llms_summary?: string;
  // Dynamic Content & CMS Settings (CR-0007)
  delivery_rules?: string;
  shipping_options?: string;
  payment_methods_config?: string;
  store_bank_accounts?: string;
  home_trust_stats?: string;
  home_trust_badges?: string;
  home_testimonials?: string;
  store_faqs?: string;
  about_brand_story?: string;
  about_values?: string;
  policy_dates?: string;
  page_returns_content?: string;
  page_shipping_content?: string;
  page_terms_content?: string;
  page_privacy_content?: string;
}

export function useSetting() {
  const settings = ref<Partial<StoreSettings> & { policy_templates?: Record<string, string> }>({});
  const loading = ref(false);
  const saving = ref(false);
  const error = ref<string | null>(null);

  const fetchSettings = async () => {
    loading.value = true;
    error.value = null;
    try {
      const response = await apiJson('/settings/admin');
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
