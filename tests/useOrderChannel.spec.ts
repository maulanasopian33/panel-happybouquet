import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useOrderChannel } from '../src/composables/useOrderChannel';
import type { OrderChannelInput } from '../src/types/orderChannel';

// Mock fetch globally
global.fetch = vi.fn();

describe('useOrderChannel', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.clear();
  });

  it('fetchChannels should fetch order channels successfully', async () => {
    const mockChannels = [{ id: 1, name: 'WhatsApp', icon_url: '/wa.png' }];
    (global.fetch as any).mockResolvedValue({
      json: () => Promise.resolve({ status: true, data: mockChannels })
    });

    const { fetchChannels, channels, loading } = useOrderChannel();
    
    await fetchChannels();

    expect(global.fetch).toHaveBeenCalled();
    const fetchCall = (global.fetch as any).mock.calls[0];
    expect(fetchCall[0]).toContain('/channels');
    
    expect(channels.value).toEqual(mockChannels);
    expect(loading.value).toBe(false);
  });

  it('createChannel should create a new channel', async () => {
    const newChannel = { id: 2, name: 'Shopee', icon_url: '/shopee.png' };
    (global.fetch as any).mockResolvedValue({
      json: () => Promise.resolve({ status: true, data: newChannel })
    });

    const { createChannel } = useOrderChannel();
    
    const input: OrderChannelInput = {
      name: 'Shopee',
      icon_url: '/shopee.png',
      is_active: true
    };

    const result = await createChannel(input);

    expect(global.fetch).toHaveBeenCalled();
    const fetchCall = (global.fetch as any).mock.calls[0];
    expect(fetchCall[0]).toContain('/channels');
    expect(fetchCall[1].method).toBe('POST');
    
    const parsedBody = JSON.parse(fetchCall[1].body);
    expect(parsedBody.name).toBe('Shopee');
    
    expect(result).toEqual(newChannel);
  });
});
