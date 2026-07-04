import apiClient from '@/lib/api-client';
import type { Worker, Job, PaginatedResponse } from '@/types';

export interface WorkerQueryParams {
  page?: number;
  limit?: number;
  status?: string;
  projectId?: string;
}

export const workersApi = {
  list: async (params?: WorkerQueryParams): Promise<PaginatedResponse<Worker>> => {
    const { data } = await apiClient.get('/workers', { params });
    return data.data;
  },
  getById: async (workerId: string): Promise<Worker> => {
    const { data } = await apiClient.get(`/workers/${workerId}`);
    return data.data;
  },
  getJobs: async (workerId: string): Promise<Job[]> => {
    const { data } = await apiClient.get(`/workers/${workerId}/jobs`);
    return data.data;
  },
  pause: async (workerId: string): Promise<Worker> => {
    const { data } = await apiClient.post(`/workers/${workerId}/pause`);
    return data.data;
  },
  resume: async (workerId: string): Promise<Worker> => {
    const { data } = await apiClient.post(`/workers/${workerId}/resume`);
    return data.data;
  },
};
