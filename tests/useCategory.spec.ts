import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useCategory } from '../src/composables/useCategory';
import type { CategoryInput } from '../src/types/category';

// Mock fetch globally
global.fetch = vi.fn();

describe('useCategory', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.clear();
  });

  it('fetchCategories should fetch categories successfully', async () => {
    const mockCategories = [{ id: 1, name: 'Buket Bunga', icon: 'Flower' }];
    (global.fetch as any).mockResolvedValue({
      json: () => Promise.resolve({ status: true, data: mockCategories })
    });

    const { fetchCategories, categories, loading } = useCategory();
    
    await fetchCategories();

    expect(global.fetch).toHaveBeenCalled();
    const fetchCall = (global.fetch as any).mock.calls[0];
    expect(fetchCall[0]).toContain('/categories');
    
    expect(categories.value).toEqual(mockCategories);
    expect(loading.value).toBe(false);
  });

  it('addCategory should create a new category', async () => {
    const newCategory = { id: 2, name: 'Buket Snack', icon: 'Cookie' };
    (global.fetch as any).mockResolvedValue({
      json: () => Promise.resolve({ status: true, data: newCategory })
    });

    const { addCategory } = useCategory();
    
    const input: CategoryInput = {
      name: 'Buket Snack',
      icon: 'Cookie'
    };

    const result = await addCategory(input);

    expect(global.fetch).toHaveBeenCalled();
    const fetchCall = (global.fetch as any).mock.calls[0];
    expect(fetchCall[0]).toContain('/categories');
    expect(fetchCall[1].method).toBe('POST');
    
    const parsedBody = JSON.parse(fetchCall[1].body);
    expect(parsedBody.name).toBe('Buket Snack');
    
    expect(result).toEqual(newCategory);
  });
});
