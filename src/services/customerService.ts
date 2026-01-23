import type { Customer, CustomerInput } from '@/types/customer';

const STORAGE_KEY = 'happy_bouquet_customers';

const generateId = () => Math.random().toString(36).substr(2, 9);

const INITIAL_DATA: Customer[] = [
  {
    id: '1',
    name: 'Budi Santoso',
    email: 'budi@example.com',
    phone: '081234567890',
    address: 'Jl. Merdeka No. 10, Jakarta',
    status: 'active',
    createdAt: new Date().toISOString(),
  },
  {
    id: '2',
    name: 'Siti Aminah',
    email: 'siti@example.com',
    phone: '089876543210',
    address: 'Jl. Melati No. 5, Bandung',
    status: 'active',
    createdAt: new Date().toISOString(),
  },
  {
    id: '3',
    name: 'Andi Wijaya',
    email: 'andi@test.com',
    phone: '085678912345',
    address: 'Jl. Pahlawan No. 2, Surabaya',
    status: 'inactive',
    createdAt: new Date().toISOString(),
  },
];

export const customerService = {
  getCustomers(): Promise<Customer[]> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (!stored) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_DATA));
          resolve(INITIAL_DATA);
        } else {
          resolve(JSON.parse(stored));
        }
      }, 500); // Simulate network delay
    });
  },

  getCustomer(id: string): Promise<Customer | undefined> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const customers = this._loadFromStorage();
        resolve(customers.find((c) => c.id === id));
      }, 300);
    });
  },

  createCustomer(data: CustomerInput): Promise<Customer> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const customers = this._loadFromStorage();
        const newCustomer: Customer = {
          id: generateId(),
          ...data,
          createdAt: new Date().toISOString(),
        };
        customers.unshift(newCustomer);
        this._saveToStorage(customers);
        resolve(newCustomer);
      }, 500);
    });
  },

  updateCustomer(id: string, data: CustomerInput): Promise<Customer> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const customers = this._loadFromStorage();
        const index = customers.findIndex((c) => c.id === id);
        if (index !== -1) {
          customers[index] = { ...customers[index], ...data };
          this._saveToStorage(customers);
          resolve(customers[index]);
        } else {
          reject('Customer not found');
        }
      }, 500);
    });
  },

  deleteCustomer(id: string): Promise<boolean> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const customers = this._loadFromStorage();
        const filtered = customers.filter((c) => c.id !== id);
        this._saveToStorage(filtered);
        resolve(true);
      }, 500);
    });
  },

  _loadFromStorage(): Customer[] {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  },

  _saveToStorage(customers: Customer[]) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(customers));
  },
};
