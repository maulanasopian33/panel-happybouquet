import { ref, computed } from 'vue';
import { useCustomer } from '@/composables/useCustomer';
import { apiJson } from '@/lib/apiFetch';
import type { Customer } from '@/types/customer';

export function useCustomerDetail(customerId: string) {
  const { getCustomer, loading } = useCustomer();
  const customer = ref<Customer | undefined>(undefined);
  const activeTab = ref('overview');
  const orders = ref<any[]>([]);
  const ordersLoading = ref(false);

  const loadOrders = async () => {
    ordersLoading.value = true;
    try {
      const response = await apiJson(`/orders?customer_id=${encodeURIComponent(customerId)}&limit=50`);
      const data = await response.json();
      if (data.status) {
        orders.value = data.data.orders;
      }
    } catch (error) {
      console.error('Failed fetching customer orders', error);
    } finally {
      ordersLoading.value = false;
    }
  };

  const customerInitials = computed(() => {
    return customer.value?.name.charAt(0).toUpperCase() || '?';
  });

  const loadCustomer = async () => {
    const data = await getCustomer(customerId);
    if (data) {
      customer.value = data;
    }
    return data;
  };

  return {
    customer,
    loading,
    activeTab,
    orders,
    ordersLoading,
    customerInitials,
    loadCustomer,
    loadOrders
  };
}