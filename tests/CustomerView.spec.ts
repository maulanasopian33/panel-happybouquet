import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import type { Customer } from '../src/types/customer';
import { useCustomer } from '../src/composables/useCustomer';
import CustomerView from '../src/views/customer/CustomerView.vue';

vi.mock('../src/composables/useCustomer', () => ({
  useCustomer: vi.fn(),
}));

describe('CustomerView', () => {
  beforeEach(() => {
    vi.mocked(useCustomer).mockReturnValue({
      customers: ref<Customer[]>([{
        id: '1',
        name: 'Pelanggan Baru',
        email: 'baru@example.com',
        phone: '',
        address: '',
        createdAt: '2026-12-31T00:00:00.000Z',
      }]),
      loading: ref(false),
      error: ref(null),
      fetchCustomers: vi.fn().mockResolvedValue(undefined),
      getCustomer: vi.fn().mockResolvedValue(undefined),
      addCustomer: vi.fn().mockResolvedValue(true),
      updateCustomer: vi.fn().mockResolvedValue(true),
      removeCustomer: vi.fn().mockResolvedValue(true),
    });
  });

  it('merender pelanggan tanpa status tanpa melempar error', async () => {
    const wrapper = mount(CustomerView, {
      global: {
        stubs: ['PageHeader', 'SearchInput', 'EmptyState', 'CustomerModal', 'RouterLink'],
      },
    });
    await flushPromises();

    expect(wrapper.find('tbody tr td:nth-child(3)').text()).toBe('—');
  });
});
