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
    const mockMaterials = [{ id: 1, name: 'Rose', stock: 10, min_stock: 5, price_per_unit: 15000, photo_url: '/public/uploads/materials/rose.jpg' }];
    (global.fetch as any).mockResolvedValue({
      json: () => Promise.resolve({ status: true, data: mockMaterials })
    });

    const { materials, fetchMaterials, loading } = useInventory();
    
    expect(materials.value).toEqual([]);
    const fetchPromise = fetchMaterials();
    expect(loading.value).toBe(true);
    
    await fetchPromise;
    
    // Composable memetakan respons snake_case API ke camelCase (field asli tetap dipertahankan via spread)
    expect(materials.value).toEqual([{
      id: 1,
      name: 'Rose',
      stock: 10,
      min_stock: 5,
      price_per_unit: 15000,
      photo_url: '/public/uploads/materials/rose.jpg',
      minStock: 5,
      pricePerUnit: 15000,
      photo: '/public/uploads/materials/rose.jpg'
    }]);
    expect(loading.value).toBe(false);
  });

  it('addMaterial should send JSON with photo_url when photo is present', async () => {
    (global.fetch as any).mockResolvedValue({
      json: () => Promise.resolve({ status: true, data: { id: 2, name: 'Lily' } })
    });

    const { addMaterial } = useInventory();
    const input: MaterialInput & { photo?: string } = {
      name: 'Lily',
      category: 'flower',
      unit: 'stem',
      pricePerUnit: 5000,
      stock: 50,
      minStock: 10,
      photo: '/public/uploads/materials/lily.png'
    };

    await addMaterial(input);

    expect(global.fetch).toHaveBeenCalledTimes(2); // 1 for create, 1 for fetchMaterials
    
    const fetchCall = (global.fetch as any).mock.calls[0];
    const fetchOptions = fetchCall[1];
    
    expect(fetchOptions.method).toBe('POST');
    // Kode memakai JSON + photo_url (string), bukan FormData + File
    expect(typeof fetchOptions.body).toBe('string');
    const parsedBody = JSON.parse(fetchOptions.body);
    expect(parsedBody.name).toBe('Lily');
    expect(parsedBody.photo_url).toBe('/public/uploads/materials/lily.png');
  });
});
