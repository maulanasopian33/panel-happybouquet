import { ref } from 'vue';
import type { OrderChannel, OrderChannelInput, ProductChannelEntry } from '@/types/orderChannel';
import { apiJson } from '@/lib/apiFetch';

export function useOrderChannel() {
  const channels = ref<OrderChannel[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  const fetchChannels = async (activeOnly = false) => {
    loading.value = true;
    error.value = null;
    try {
      const url = activeOnly ? '/channels?active=true' : '/channels';
      const res = await apiJson(url);
      const data = await res.json();
      if (data.status) channels.value = data.data;
    } catch (err) {
      console.error('Failed fetching channels', err);
      error.value = 'Gagal memuat channel';
    } finally {
      loading.value = false;
    }
  };

  const createChannel = async (input: OrderChannelInput) => {
    loading.value = true;
    error.value = null;
    try {
      const res = await apiJson('/channels', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!data.status) throw new Error(data.message);
      await fetchChannels();
      return data.data as OrderChannel;
    } catch (err: any) {
      console.error('Failed creating channel', err);
      error.value = err.message || 'Gagal membuat channel';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  const updateChannel = async (id: number, input: Partial<OrderChannelInput>) => {
    loading.value = true;
    error.value = null;
    try {
      const res = await apiJson(`/channels/${id}`, {
        method: 'PUT',
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!data.status) throw new Error(data.message);
      await fetchChannels();
      return data.data as OrderChannel;
    } catch (err: any) {
      console.error('Failed updating channel', err);
      error.value = err.message || 'Gagal mengupdate channel';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  const deleteChannel = async (id: number) => {
    loading.value = true;
    error.value = null;
    try {
      const res = await apiJson(`/channels/${id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!data.status) throw new Error(data.message);
      await fetchChannels();
    } catch (err: any) {
      console.error('Failed deleting channel', err);
      error.value = err.message || 'Gagal menghapus channel';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  const setProductChannels = async (productId: string | number, entries: ProductChannelEntry[]) => {
    loading.value = true;
    error.value = null;
    try {
      const res = await apiJson(`/products/${productId}/channels`, {
        method: 'POST',
        body: JSON.stringify(entries),
      });
      const data = await res.json();
      if (!data.status) throw new Error(data.message);
      return data.data;
    } catch (err: any) {
      console.error('Failed setting product channels', err);
      error.value = err.message || 'Gagal mengatur channel produk';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  return {
    channels,
    loading,
    error,
    fetchChannels,
    createChannel,
    updateChannel,
    deleteChannel,
    setProductChannels,
  };
}
