import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useProduct } from '../src/composables/useProduct';
import type { ProductInput } from '../src/types/product';

// Mock fetch globally
global.fetch = vi.fn();

// Mock useOrderChannel
vi.mock('../src/composables/useOrderChannel', () => ({
  useOrderChannel: () => ({
    setProductChannels: vi.fn().mockResolvedValue(true)
  })
}));

describe('useProduct', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.clear();
  });

  it('addProduct should use FormData when photo is present', async () => {
    (global.fetch as any).mockResolvedValue({
      json: () => Promise.resolve({ status: true, data: { id: 1, name: 'Bouquet' } })
    });

    const { addProduct } = useProduct();
    const photoFile = new File([''], 'bouquet.png', { type: 'image/png' });
    
    const input: ProductInput = {
      name: 'Rose Bouquet',
      description: 'Beautiful red roses',
      sellingPrice: 150000,
      baseCost: 100000,
      laborCost: 20000,
      type: 'ready',
      categoryId: 1,
      photo: photoFile
    };

    await addProduct(input);

    expect(global.fetch).toHaveBeenCalled();
    
    // First fetch should be POST /products with FormData
    const fetchCall = (global.fetch as any).mock.calls[0];
    const fetchOptions = fetchCall[1];
    
    expect(fetchOptions.method).toBe('POST');
    expect(fetchOptions.body).toBeInstanceOf(FormData);
    expect(fetchOptions.body.get('name')).toBe('Rose Bouquet');
    expect(fetchOptions.body.get('photo')).toBe(photoFile);
  });

  it('addProduct should use JSON when photo is absent', async () => {
    (global.fetch as any).mockResolvedValue({
      json: () => Promise.resolve({ status: true, data: { id: 2, name: 'Box' } })
    });

    const { addProduct } = useProduct();
    
    const input: ProductInput = {
      name: 'Flower Box',
      description: 'Elegant flower box',
      sellingPrice: 200000,
      baseCost: 150000,
      laborCost: 20000,
      type: 'preorder',
      preorder_duration: 3,
      categoryId: 2
    };

    await addProduct(input);

    expect(global.fetch).toHaveBeenCalled();
    
    const fetchCall = (global.fetch as any).mock.calls[0];
    const fetchOptions = fetchCall[1];
    
    expect(fetchOptions.method).toBe('POST');
    expect(typeof fetchOptions.body).toBe('string'); // JSON string
    
    const parsedBody = JSON.parse(fetchOptions.body);
    expect(parsedBody.name).toBe('Flower Box');
    expect(parsedBody.type).toBe('preorder');
    expect(parsedBody.preorder_duration).toBe(3);
  });
});
