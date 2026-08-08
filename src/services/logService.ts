import { apiJson } from '@/lib/apiFetch';

export const logService = {
  async listFiles(): Promise<any> {
    const res = await apiJson('/logs');
    const data = await res.json();
    if (!data.status) throw new Error(data.message);
    return data.data;
  },

  async getFile(date: string): Promise<any> {
    const res = await apiJson(`/logs/${date}`);
    const data = await res.json();
    if (!data.status) throw new Error(data.message);
    return data.data;
  }
};
