import { ref, computed } from 'vue';
import { useCustomer } from '@/composables/useCustomer';
import type { Customer } from '@/types/customer';

export function useCustomerDetail(customerId: string) {
  const { getCustomer, loading } = useCustomer();
  const customer = ref<Customer | undefined>(undefined);
  const activeTab = ref('overview');

  // Mock Orders Data (Moved from View)
  const mockOrders = [
    {
      id: '#ORD-7752',
      date: '2026-01-20',
      total: 'Rp 450.000',
      status: 'completed',
      items: 2,
    },
    {
      id: '#ORD-7710',
      date: '2026-01-15',
      total: 'Rp 1.250.000',
      status: 'processing',
      items: 5,
    },
    {
      id: '#ORD-7650',
      date: '2025-12-28',
      total: 'Rp 320.000',
      status: 'cancelled',
      items: 1,
    },
     {
      id: '#ORD-7590',
      date: '2025-12-10',
      total: 'Rp 850.000',
      status: 'completed',
      items: 3,
    },
  ];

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
    mockOrders,
    customerInitials,
    loadCustomer
  };
}
