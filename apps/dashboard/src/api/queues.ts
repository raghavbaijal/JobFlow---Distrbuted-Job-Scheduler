import apiClient from '@/lib/api-client';
import type { Queue, QueueWithMetrics, QueueMetrics, PaginatedResponse } from '@/types';

export interface CreateQueueInput {
  name: string;
  description?: string;
  concurrencyLimit?: number;
  priority?: number;
  maxRetries?: number;
  visibilityTimeout?: number;
  pollingInterval?: number;
  isDefault?: boolean;
  metadata?: Record<string, unknown>;
  defaultRetryPolicyId?: string;
}

export const queuesApi = {
  list: async (projectId: string, params?: { page?: number; limit?: number; search?: string; state?: string }): Promise<PaginatedResponse<QueueWithMetrics>> => {
    const { data } = await apiClient.get(`/projects/${projectId}/queues`, { params });
    return data.data;
  },
  getById: async (queueId: string): Promise<QueueWithMetrics> => {
    const { data } = await apiClient.get(`/queues/${queueId}`);
    return data.data;
  },
  create: async (projectId: string, input: CreateQueueInput): Promise<Queue> => {
    const { data } = await apiClient.post(`/projects/${projectId}/queues`, input);
    return data.data;
  },
  update: async (queueId: string, input: Partial<CreateQueueInput>): Promise<Queue> => {
    const { data } = await apiClient.patch(`/queues/${queueId}`, input);
    return data.data;
  },
  delete: async (queueId: string): Promise<void> => {
    await apiClient.delete(`/queues/${queueId}`);
  },
  pause: async (queueId: string): Promise<Queue> => {
    const { data } = await apiClient.post(`/queues/${queueId}/pause`);
    return data.data;
  },
  resume: async (queueId: string): Promise<Queue> => {
    const { data } = await apiClient.post(`/queues/${queueId}/resume`);
    return data.data;
  },
  getMetrics: async (queueId: string): Promise<QueueMetrics> => {
    const { data } = await apiClient.get(`/queues/${queueId}/metrics`);
    return data.data;
  },
};
