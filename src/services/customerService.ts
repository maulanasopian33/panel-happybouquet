import type { Customer, CustomerInput } from '@/types/customer';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const getHeaders = () => {
  const token = localStorage.getItem('token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
};

export const customerService = {
  async getCustomers(): Promise<Customer[]> {
    const response = await fetch(`${API_URL}/customers`, {
      headers: getHeaders()
    });
    const data = await response.json();
    if (!data.status) throw new Error(data.message || 'Failed to fetch customers');
    return data.data;
  },

  async getCustomer(id: string): Promise<Customer | undefined> {
    const response = await fetch(`${API_URL}/customers/${id}`, {
      headers: getHeaders()
    });
    const data = await response.json();
    if (!data.status) throw new Error(data.message || 'Failed to fetch customer');
    return data.data;
  },

  async createCustomer(data: CustomerInput): Promise<Customer> {
    const response = await fetch(`${API_URL}/customers`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    const resData = await response.json();
    if (!resData.status) throw new Error(resData.message || 'Failed to create customer');
    return resData.data;
  },

  async updateCustomer(id: string, data: CustomerInput): Promise<Customer> {
    const response = await fetch(`${API_URL}/customers/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    const resData = await response.json();
    if (!resData.status) throw new Error(resData.message || 'Failed to update customer');
    return resData.data;
  },

  async deleteCustomer(id: string): Promise<boolean> {
    const response = await fetch(`${API_URL}/customers/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    const data = await response.json();
    if (!data.status) throw new Error(data.message || 'Failed to delete customer');
    return true;
  }
};

