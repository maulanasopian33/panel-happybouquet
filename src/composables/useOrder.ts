import { ref } from 'vue';
import { apiJson } from '@/lib/apiFetch';

export function useOrder() {
  const orders = ref<any[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);
  const totalOrders = ref(0);

  let request = 0
  const fetchOrders = async (page = 1, limit = 20, filters: Record<string,string> = {}) => {
    const current = ++request
    loading.value = true;
    error.value = null;
    try {
      const response = await apiJson(`/orders?page=${page}&limit=${limit}&${new URLSearchParams(filters)}`);
      const data = await response.json();
      if (request !== current) return
      if (!data.status) throw new Error(data.message)
      if (data.status) {
        orders.value = data.data.orders;
        totalOrders.value = data.data.total;
      }
    } catch (err) {
      if (request !== current) return
      console.error('Failed fetching orders', err);
      error.value = 'Gagal memuat pesanan';
    } finally {
      if (request === current) loading.value = false;
    }
  };

  const createOrder = async (orderData: { customer_id: number; product_id: number; quantity: number; notes?: string }) => {
    loading.value = true;
    error.value = null;
    try {
      const response = await apiJson('/orders', {
        method: 'POST',
        body: JSON.stringify(orderData)
      });
      const data = await response.json();
      if (!data.status) throw new Error(data.message);
      await fetchOrders();
      return data.data;
    } catch (err: any) {
      console.error('Failed creating order', err);
      error.value = err.message || 'Gagal membuat pesanan';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  const confirmPayment = async (orderId: number | string) => {
    loading.value = true;
    error.value = null;
    try {
      const response = await apiJson(`/orders/${orderId}/confirm-payment`, {
        method: 'PATCH'
      });
      const data = await response.json();
      if (!data.status) throw new Error(data.message);
      await fetchOrders();
      return data;
    } catch (err: any) {
      console.error('Failed confirming payment', err);
      error.value = err.message || 'Gagal konfirmasi pembayaran';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  const confirmRemainingPayment = async (orderId: number | string) => {
    loading.value = true;
    error.value = null;
    try {
      const response = await apiJson(`/orders/${orderId}/confirm-remaining-payment`, {
        method: 'PATCH'
      });
      const data = await response.json();
      if (!data.status) throw new Error(data.message);
      await fetchOrders();
      return data;
    } catch (err: any) {
      console.error('Failed confirming remaining payment', err);
      error.value = err.message || 'Gagal mengonfirmasi sisa pembayaran';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  const payWorkerFees = async (orderId: number | string) => {
    loading.value = true;
    error.value = null;
    try {
      const response = await apiJson(`/orders/${orderId}/pay-worker-fees`, {
        method: 'PATCH'
      });
      const data = await response.json();
      if (!data.status) throw new Error(data.message);
      await fetchOrders();
      return data;
    } catch (err: any) {
      console.error('Failed paying worker fees', err);
      error.value = err.message || 'Gagal membayar biaya pekerja';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  const calculateProfit = async (orderId: number | string) => {
    loading.value = true;
    error.value = null;
    try {
      const response = await apiJson(`/orders/${orderId}/profit`);
      const data = await response.json();
      if (!data.status) throw new Error(data.message);
      return data.data;
    } catch (err: any) {
      console.error('Failed calculating profit', err);
      error.value = err.message || 'Gagal menghitung profit';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  const allocateProfit = async (orderId: number | string, allocations: { fund_account_id: number; amount: number }[]) => {
    loading.value = true;
    error.value = null;
    try {
      const response = await apiJson(`/orders/${orderId}/allocate-profit`, {
        method: 'POST',
        body: JSON.stringify({ allocations })
      });
      const data = await response.json();
      if (!data.status) throw new Error(data.message);
      return data.data;
    } catch (err: any) {
      console.error('Failed allocating profit', err);
      error.value = err.message || 'Gagal mengalokasikan profit';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  const getOrderById = async (orderId: number | string) => {
    loading.value = true;
    error.value = null;
    try {
      const response = await apiJson(`/orders/${orderId}`);
      const data = await response.json();
      if (!data.status) throw new Error(data.message);
      return data.data;
    } catch (err: any) {
      console.error('Failed fetching order by id', err);
      error.value = err.message || 'Gagal memuat detail pesanan';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  type OrderStatus = 'in_production' | 'completed' | 'cancelled';

  const updateOrderStatus = async (orderId: number | string, status: OrderStatus) => {
    loading.value = true;
    error.value = null;
    try {
      const response = await apiJson(`/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      const data = await response.json();
      if (!data.status) throw new Error(data.message);
      await fetchOrders();
      return data.data;
    } catch (err: any) {
      console.error('Failed updating order status', err);
      error.value = err.message || 'Gagal mengupdate status pesanan';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  return {
    orders,
    loading,
    error,
    totalOrders,
    fetchOrders,
    getOrderById,
    createOrder,
    updateOrderStatus,
    confirmPayment,
    confirmRemainingPayment,
    payWorkerFees,
    calculateProfit,
    allocateProfit
  };
}
