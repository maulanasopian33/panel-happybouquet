import { ref, onMounted } from 'vue';
import type { Customer, CustomerInput } from '@/types/customer';
import { customerService } from '@/services/customerService';

export function useCustomer() {
  const customers = ref<Customer[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  const fetchCustomers = async () => {
    loading.value = true;
    error.value = null;
    try {
      customers.value = await customerService.getCustomers();
    } catch (err) {
      error.value = 'Failed to load customers';
      console.error(err);
    } finally {
      loading.value = false;
    }
  };

  const getCustomer = async (id: string) => {
    loading.value = true;
    try {
      return await customerService.getCustomer(id);
    } catch (err) {
      error.value = 'Failed to load customer';
      console.error(err);
      return undefined;
    } finally {
      loading.value = false;
    }
  };

  const addCustomer = async (customerData: CustomerInput) => {
    loading.value = true;
    error.value = null;
    try {
      await customerService.createCustomer(customerData);
      await fetchCustomers(); // Refresh list
      return true;
    } catch (err) {
      error.value = 'Failed to create customer';
      console.error(err);
      return false;
    } finally {
      loading.value = false;
    }
  };

  const updateCustomer = async (id: string, customerData: CustomerInput) => {
    loading.value = true;
    error.value = null;
    try {
      await customerService.updateCustomer(id, customerData);
      await fetchCustomers(); // Refresh list
      return true;
    } catch (err) {
      error.value = 'Failed to update customer';
      console.error(err);
      return false;
    } finally {
      loading.value = false;
    }
  };

  const removeCustomer = async (id: string) => {
    loading.value = true;
    error.value = null;
    try {
      await customerService.deleteCustomer(id);
      await fetchCustomers(); // Refresh list
      return true;
    } catch (err) {
      error.value = 'Failed to delete customer';
      console.error(err);
      return false;
    } finally {
      loading.value = false;
    }
  };

  return {
    customers,
    loading,
    error,
    fetchCustomers,
    getCustomer,
    addCustomer,
    updateCustomer,
    removeCustomer,
  };
}
