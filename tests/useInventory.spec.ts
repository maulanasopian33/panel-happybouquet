import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useInventory } from '../src/composables/useInventory';
import type { MaterialInput } from '../src/types/inventory';

// Mock fetch globally
global.fetch = vi.fn();

describe('useInventory', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.clear();
  });

  it('fetchMaterials should fetch data and update state', async () => {
    const mockMaterials = [{ id: 1, name: 'Rose', stock: 10, minStock: 5 }];
    (global.fetch as any).mockResolvedValue({
      json: () => Promise.resolve({ status: true, data: mockMaterials })
    });

    const { materials, fetchMaterials, loading } = useInventory();
    
    expect(materials.value).toEqual([]);
    const fetchPromise = fetchMaterials();
    expect(loading.value).toBe(true);
    
    await fetchPromise;
    
    expect(materials.value).toEqual(mockMaterials);
    expect(loading.value).toBe(false);
  });

  it('addMaterial should use FormData when photo is present', async () => {
    (global.fetch as any).mockResolvedValue({
      json: () => Promise.resolve({ status: true, data: { id: 2, name: 'Lily' } })
    });

    const { addMaterial } = useInventory();
    const photoFile = new File([''], 'test.png', { type: 'image/png' });
    const input: MaterialInput & { photo?: File } = {
      name: 'Lily',
      category: 'flower',
      unit: 'stem',
      pricePerUnit: 5000,
      stock: 50,
      minStock: 10,
      photo: photoFile
    };

    await addMaterial(input);

    expect(global.fetch).toHaveBeenCalledTimes(2); // 1 for create, 1 for fetchMaterials
    
    const fetchCall = (global.fetch as any).mock.calls[0];
    const fetchOptions = fetchCall[1];
    
    expect(fetchOptions.method).toBe('POST');
    expect(fetchOptions.body).toBeInstanceOf(FormData);
    expect(fetchOptions.body.get('name')).toBe('Lily');
    expect(fetchOptions.body.get('photo')).toBe(photoFile);
  });
});
