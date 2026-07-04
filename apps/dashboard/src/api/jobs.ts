import apiClient from '@/lib/api-client';
import type { Job, PaginatedResponse } from '@/types';

export interface CreateJobInput {
  name?: string;
  description?: string;
  payload: Record<string, unknown>;
  priority?: number;
  delay?: number;
  runAt?: string;
  idempotencyKey?: string;
  tags?: string[];
  retryPolicyId?: string;
  metadata?: Record<string, unknown>;
}

export interface JobQueryParams {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export const jobsApi = {
  list: async (queueId: string, params?: JobQueryParams): Promise<PaginatedResponse<Job>> => {
    const { data } = await apiClient.get(`/queues/${queueId}/jobs`, { params });
    return data.data;
  },
  getById: async (jobId: string): Promise<Job> => {
    const { data } = await apiClient.get(`/jobs/${jobId}`);
    return data.data;
  },
  create: async (queueId: string, input: CreateJobInput): Promise<Job> => {
    const { data } = await apiClient.post(`/queues/${queueId}/jobs`, input);
    return data.data;
  },
  update: async (jobId: string, input: Partial<CreateJobInput>): Promise<Job> => {
    const { data } = await apiClient.patch(`/jobs/${jobId}`, input);
    return data.data;
  },
  delete: async (jobId: string): Promise<void> => {
    await apiClient.delete(`/jobs/${jobId}`);
  },
  retry: async (jobId: string): Promise<Job> => {
    const { data } = await apiClient.post(`/jobs/${jobId}/retry`);
    return data.data;
  },
  cancel: async (jobId: string): Promise<Job> => {
    const { data } = await apiClient.post(`/jobs/${jobId}/cancel`);
    return data.data;
  },
  schedule: async (jobId: string, runAt: string): Promise<Job> => {
    const { data } = await apiClient.post(`/jobs/${jobId}/schedule`, { runAt });
    return data.data;
  },
};
