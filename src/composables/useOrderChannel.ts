import { ref } from 'vue';
import type { OrderChannel, OrderChannelInput, ProductChannelEntry } from '@/types/orderChannel';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export function useOrderChannel() {
  const channels = ref<OrderChannel[]>([]);
  const loading = ref(false);

  const getHeaders = () => {
    const token = localStorage.getItem('token');
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
  };

  const fetchChannels = async (activeOnly = false) => {
    loading.value = true;
    try {
      const url = activeOnly
        ? `${API_URL}/channels?active=true`
        : `${API_URL}/channels`;
      const res = await fetch(url, { headers: getHeaders() });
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
      const res = await fetch(`${API_URL}/channels`, {
        method: 'POST',
        headers: getHeaders(),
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
      const res = await fetch(`${API_URL}/channels/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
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
      const res = await fetch(`${API_URL}/channels/${id}`, {
        method: 'DELETE',
        headers: getHeaders(),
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
    const res = await fetch(`${API_URL}/products/${productId}/channels`, {
      method: 'POST',
      headers: getHeaders(),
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
