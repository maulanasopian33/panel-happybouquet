import { apiJson } from '@/lib/apiFetch';

export interface LogFilterParams {
  level?: string;
  q?: string;
  limit?: number;
}

export const logService = {
  async listFiles(): Promise<any[]> {
    const res = await apiJson('/logs');
    const data = await res.json();
    if (!data.status) throw new Error(data.message);
    return data.data;
  },

  async getFile(date: string, params?: LogFilterParams): Promise<any[]> {
    const query = new URLSearchParams();
    if (params?.level && params.level !== 'all') query.set('level', params.level);
    if (params?.q) query.set('q', params.q);
    if (params?.limit) query.set('limit', String(params.limit));

    const qs = query.toString();
    const endpoint = `/logs/${date}${qs ? `?${qs}` : ''}`;
    const res = await apiJson(endpoint);
    const data = await res.json();
    if (!data.status) throw new Error(data.message);
    return data.data;
  }
};
