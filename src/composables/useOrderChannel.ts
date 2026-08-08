import { ref } from 'vue';
import type { OrderChannel, OrderChannelInput, ProductChannelEntry } from '@/types/orderChannel';
import { apiJson } from '@/lib/apiFetch';

export function useOrderChannel() {
  const channels = ref<OrderChannel[]>([]);
  const loading = ref(false);

  const fetchChannels = async (activeOnly = false) => {
    loading.value = true;
    try {
      const url = activeOnly ? '/channels?active=true' : '/channels';
      const res = await apiJson(url);
      const data = await res.json();
      if (data.status) channels.value = data.data;
    } catch (err) {
      console.error('Failed fetching channels', err);
    } finally {
      loading.value = false;
    }
  };

  const createChannel = async (input: OrderChannelInput) => {
    loading.value = true;
    try {
      const res = await apiJson('/channels', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!data.status) throw new Error(data.message);
      await fetchChannels();
      return data.data as OrderChannel;
    } catch (err) {
      console.error('Failed creating channel', err);
      throw err;
    } finally {
      loading.value = false;
    }
  };

  const updateChannel = async (id: number, input: Partial<OrderChannelInput>) => {
    loading.value = true;
    try {
      const res = await apiJson(`/channels/${id}`, {
        method: 'PUT',
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!data.status) throw new Error(data.message);
      await fetchChannels();
      return data.data as OrderChannel;
    } catch (err) {
      console.error('Failed updating channel', err);
      throw err;
    } finally {
      loading.value = false;
    }
  };

  const deleteChannel = async (id: number) => {
    loading.value = true;
    try {
      const res = await apiJson(`/channels/${id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!data.status) throw new Error(data.message);
      await fetchChannels();
    } catch (err) {
      console.error('Failed deleting channel', err);
      throw err;
    } finally {
      loading.value = false;
    }
  };

  const setProductChannels = async (productId: string | number, entries: ProductChannelEntry[]) => {
    const res = await apiJson(`/products/${productId}/channels`, {
      method: 'POST',
      body: JSON.stringify(entries),
    });
    const data = await res.json();
    if (!data.status) throw new Error(data.message);
    return data.data;
  };

  return {
    channels,
    loading,
    fetchChannels,
    createChannel,
    updateChannel,
    deleteChannel,
    setProductChannels,
  };
}
