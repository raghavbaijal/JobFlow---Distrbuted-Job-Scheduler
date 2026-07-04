import apiClient from '@/lib/api-client';
import type { Organization } from '@/types';

export const organizationsApi = {
  list: async (): Promise<Organization[]> => {
    const { data } = await apiClient.get('/organizations');
    return data.data;
  },
  getById: async (id: string): Promise<Organization> => {
    const { data } = await apiClient.get(`/organizations/${id}`);
    return data.data;
  },
  update: async (id: string, body: { name: string }): Promise<Organization> => {
    const { data } = await apiClient.patch(`/organizations/${id}`, body);
    return data.data;
  },
};
