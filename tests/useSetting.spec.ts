import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useSetting } from '../src/composables/useSetting';

// Mock fetch globally
global.fetch = vi.fn();

describe('useSetting', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('fetchSettings mengisi settings dari GET /settings', async () => {
    (global.fetch as any).mockResolvedValue({
      json: () => Promise.resolve({ status: true, data: { brand_name: 'HappyBouquet', whatsapp_number: '628111' } })
    });

    const { settings, fetchSettings } = useSetting();
    await fetchSettings();

    expect(global.fetch).toHaveBeenCalled();
    expect((global.fetch as any).mock.calls[0][0]).toContain('/settings');
    expect(settings.value.brand_name).toBe('HappyBouquet');
    expect(settings.value.whatsapp_number).toBe('628111');
  });

  it('saveSettings mengirim PUT dengan body JSON dan melempar saat gagal', async () => {
    (global.fetch as any).mockResolvedValue({
      json: () => Promise.resolve({ status: false, message: 'Token tidak valid' })
    });

    const { saveSettings, error } = useSetting();
    await expect(saveSettings({ brand_name: 'Baru' })).rejects.toThrow('Token tidak valid');
    expect((global.fetch as any).mock.calls[0][1].method).toBe('PUT');
    expect(JSON.parse((global.fetch as any).mock.calls[0][1].body)).toEqual({ brand_name: 'Baru' });
    expect(error.value).toBe('Token tidak valid');
  });
});
