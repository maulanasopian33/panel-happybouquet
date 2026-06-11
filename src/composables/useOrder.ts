import { ref } from 'vue';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export function useOrder() {
  const orders = ref<any[]>([]);
  const loading = ref(false);
  const totalOrders = ref(0);

  const getHeaders = () => {
    const token = localStorage.getItem('token');
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
  };

  const fetchOrders = async (page = 1, limit = 20) => {
    loading.value = true;
    try {
      const response = await fetch(`${API_URL}/orders?page=${page}&limit=${limit}`, {
        headers: getHeaders()
      });
      const data = await response.json();
      if (data.status) {
        orders.value = data.data.orders;
        totalOrders.value = data.data.total;
      }
    } catch (error) {
      console.error('Failed fetching orders', error);
    } finally {
      loading.value = false;
    }
  };

  const createOrder = async (orderData: { customer_id: number; product_id: number; quantity: number; notes?: string }) => {
    loading.value = true;
    try {
      const response = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(orderData)
      });
      const data = await response.json();
      if (!data.status) throw new Error(data.message);
      await fetchOrders();
      return data.data;
    } catch (error) {
      console.error('Failed creating order', error);
      throw error;
    } finally {
      loading.value = false;
    }
  };

  const confirmPayment = async (orderId: number) => {
    loading.value = true;
    try {
      const response = await fetch(`${API_URL}/orders/${orderId}/confirm-payment`, {
        method: 'PATCH',
        headers: getHeaders()
      });
      const data = await response.json();
      if (!data.status) throw new Error(data.message);
      await fetchOrders();
      return data;
    } catch (error) {
      console.error('Failed confirming payment', error);
      throw error;
    } finally {
      loading.value = false;
    }
  };

  const payWorkerFees = async (orderId: number) => {
    loading.value = true;
    try {
      const response = await fetch(`${API_URL}/orders/${orderId}/pay-worker-fees`, {
        method: 'PATCH',
        headers: getHeaders()
      });
      const data = await response.json();
      if (!data.status) throw new Error(data.message);
      await fetchOrders();
      return data;
    } catch (error) {
      console.error('Failed paying worker fees', error);
      throw error;
    } finally {
      loading.value = false;
    }
  };

  const calculateProfit = async (orderId: number) => {
    loading.value = true;
    try {
      const response = await fetch(`${API_URL}/orders/${orderId}/profit`, {
        headers: getHeaders()
      });
      const data = await response.json();
      if (!data.status) throw new Error(data.message);
      return data.data;
    } catch (error) {
      console.error('Failed calculating profit', error);
      throw error;
    } finally {
      loading.value = false;
    }
  };

  const allocateProfit = async (orderId: number, allocations: { fund_account_id: number; amount: number }[]) => {
    loading.value = true;
    try {
      const response = await fetch(`${API_URL}/orders/${orderId}/allocate-profit`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ allocations })
      });
      const data = await response.json();
      if (!data.status) throw new Error(data.message);
      return data.data;
    } catch (error) {
      console.error('Failed allocating profit', error);
      throw error;
    } finally {
      loading.value = false;
    }
  };

  const getOrderById = async (orderId: number) => {
    loading.value = true;
    try {
      const response = await fetch(`${API_URL}/orders/${orderId}`, {
        headers: getHeaders()
      });
      const data = await response.json();
      if (!data.status) throw new Error(data.message);
      return data.data;
    } catch (error) {
      console.error('Failed fetching order by id', error);
      throw error;
    } finally {
      loading.value = false;
    }
  };

  const updateOrderStatus = async (orderId: number, status: 'in_production' | 'completed' | 'cancelled') => {
    loading.value = true;
    try {
      const response = await fetch(`${API_URL}/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify({ status })
      });
      const data = await response.json();
      if (!data.status) throw new Error(data.message);
      await fetchOrders();
      return data.data;
    } catch (error) {
      console.error('Failed updating order status', error);
      throw error;
    } finally {
      loading.value = false;
    }
  };

  return {
    orders,
    loading,
    totalOrders,
    fetchOrders,
    getOrderById,
    createOrder,
    updateOrderStatus,
    confirmPayment,
    payWorkerFees,
    calculateProfit,
    allocateProfit
  };
}
