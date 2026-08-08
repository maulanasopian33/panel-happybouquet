import type { Customer, CustomerInput } from '@/types/customer';
import { apiJson } from '@/lib/apiFetch';

export const customerService = {
  async getCustomers(): Promise<Customer[]> {
    const response = await apiJson('/customers');
    const data = await response.json();
    if (!data.status) throw new Error(data.message || 'Failed to fetch customers');
    return data.data;
  },

  async getCustomer(id: string): Promise<Customer | undefined> {
    const response = await apiJson(`/customers/${id}`);
    const data = await response.json();
    if (!data.status) throw new Error(data.message || 'Failed to fetch customer');
    return data.data;
  },

  async createCustomer(data: CustomerInput): Promise<Customer> {
    const response = await apiJson('/customers', {
      method: 'POST',
      body: JSON.stringify(data)
    });
    const resData = await response.json();
    if (!resData.status) throw new Error(resData.message || 'Failed to create customer');
    return resData.data;
  },

  async updateCustomer(id: string, data: CustomerInput): Promise<Customer> {
    const response = await apiJson(`/customers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
    const resData = await response.json();
    if (!resData.status) throw new Error(resData.message || 'Failed to update customer');
    return resData.data;
  },

  async deleteCustomer(id: string): Promise<boolean> {
    const response = await apiJson(`/customers/${id}`, {
      method: 'DELETE'
    });
    const data = await response.json();
    if (!data.status) throw new Error(data.message || 'Failed to delete customer');
    return true;
  }
};
