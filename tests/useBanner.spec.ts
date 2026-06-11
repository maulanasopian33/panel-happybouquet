import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useBanner } from '../src/composables/useBanner';

// Mock fetch globally
global.fetch = vi.fn();

describe('useBanner', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.clear();
  });

  it('fetchBanners should fetch banners successfully', async () => {
    const mockBanners = [{ id: 1, title: 'Promo Diskon', imageUrl: '/banner.jpg', link: '/promo', order: 1 }];
    (global.fetch as any).mockResolvedValue({
      json: () => Promise.resolve({ status: true, data: mockBanners })
    });

    const { fetchBanners, banners, loading } = useBanner();
    
    await fetchBanners();

    expect(global.fetch).toHaveBeenCalled();
    const fetchCall = (global.fetch as any).mock.calls[0];
    expect(fetchCall[0]).toContain('/banners');
    
    expect(banners.value).toEqual(mockBanners);
    expect(loading.value).toBe(false);
  });

  it('addBanner should create a new banner using FormData', async () => {
    const newBanner = { id: 2, title: 'New Banner', imageUrl: '/banner2.jpg', link: '/', order: 2 };
    (global.fetch as any).mockResolvedValue({
      json: () => Promise.resolve({ status: true, data: newBanner })
    });

    const { addBanner } = useBanner();
    
    const formData = new FormData();
    formData.append('title', 'New Banner');
    formData.append('order', '2');

    const result = await addBanner(formData);

    expect(global.fetch).toHaveBeenCalled();
    const fetchCall = (global.fetch as any).mock.calls[0];
    expect(fetchCall[0]).toContain('/banners');
    expect(fetchCall[1].method).toBe('POST');
    expect(fetchCall[1].body).toBeInstanceOf(FormData);
    
    expect(result).toEqual(newBanner);
  });
});
