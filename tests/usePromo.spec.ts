import { describe, it, expect, vi, beforeEach } from 'vitest';
import { usePromo } from '../src/composables/usePromo';
import type { PromoInput } from '../src/types/promo';

// Mock fetch globally
global.fetch = vi.fn();

describe('usePromo', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.clear();
  });

  it('fetchPromos should fetch promos successfully', async () => {
    const mockPromos = [{ id: 'uuid-1', name: 'Diskon 10%', code: 'DISC10', type: 'percentage', value: 10, status: 'active' }];
    (global.fetch as any).mockResolvedValue({
      json: () => Promise.resolve({ status: true, data: mockPromos })
    });

    const { fetchPromos, promos, loading } = usePromo();
    
    await fetchPromos();

    expect(global.fetch).toHaveBeenCalled();
    const fetchCall = (global.fetch as any).mock.calls[0];
    expect(fetchCall[0]).toContain('/promos');
    
    expect(promos.value).toEqual(mockPromos);
    expect(loading.value).toBe(false);
  });

  it('addPromo should create a new promo', async () => {
    const newPromo = { id: 'uuid-2', name: 'Potongan 50k', code: 'POT50K', type: 'fixed_amount', value: 50000, status: 'active' };
    (global.fetch as any).mockResolvedValue({
      json: () => Promise.resolve({ status: true, data: newPromo })
    });

    const { addPromo } = usePromo();
    
    const input: PromoInput = {
      name: 'Potongan 50k',
      code: 'POT50K',
      type: 'fixed_amount',
      value: 50000,
      minOrderAmount: 100000,
      status: 'active'
    };

    const result = await addPromo(input);

    expect(global.fetch).toHaveBeenCalled();
    const fetchCall = (global.fetch as any).mock.calls[0];
    expect(fetchCall[0]).toContain('/promos');
    expect(fetchCall[1].method).toBe('POST');
    
    const parsedBody = JSON.parse(fetchCall[1].body);
    expect(parsedBody.name).toBe('Potongan 50k');
    
    expect(result).toEqual(newPromo);
  });
});
