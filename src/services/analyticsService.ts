import { apiJson } from '@/lib/apiFetch';

export interface AnalyticsOverview {
  real_visitors: {
    active_now: number;
    total_today: number;
    top_pages: { url: string; views: number }[];
    top_actions: { name: string; count: number }[];
    recent_feed: any[];
  };
  bot_intelligence: {
    active_now: number;
    total_today: number;
    top_targets: { url: string; count: number }[];
    top_bot_names: { name: string; count: number }[];
    top_categories: { name: string; count: number }[];
    recent_feed: any[];
  };
  timestamp: number;
}

export const analyticsService = {
  async getOverview(): Promise<AnalyticsOverview> {
    const res = await apiJson('/analytics/overview');
    const data = await res.json();
    if (!data.status) throw new Error(data.message || 'Gagal memuat overview analitik');
    return data.data;
  },

  async getVisitorLogs(page = 1, limit = 20): Promise<{ logs: any[]; pagination: any }> {
    const res = await apiJson(`/analytics/visitors?page=${page}&limit=${limit}`);
    const data = await res.json();
    if (!data.status) throw new Error(data.message || 'Gagal memuat log pengunjung');
    return data.data;
  },

  async getBotLogs(page = 1, limit = 20): Promise<{ logs: any[]; pagination: any }> {
    const res = await apiJson(`/analytics/bots?page=${page}&limit=${limit}`);
    const data = await res.json();
    if (!data.status) throw new Error(data.message || 'Gagal memuat log bot');
    return data.data;
  },
};
