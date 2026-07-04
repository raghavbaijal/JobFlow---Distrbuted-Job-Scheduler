import apiClient from '@/lib/api-client';
import type { RetryPolicy } from '@/types';

export interface CreateRetryPolicyInput {
  name: string;
  maxAttempts?: number;
  backoffType?: 'CONSTANT' | 'LINEAR' | 'EXPONENTIAL';
  backoffDelayMs?: number;
  maxBackoffDelayMs?: number;
  backoffMultiplier?: number;
}

export const retryPoliciesApi = {
  create: async (projectId: string, input: CreateRetryPolicyInput): Promise<RetryPolicy> => {
    const { data } = await apiClient.post(`/projects/${projectId}/retry-policies`, input);
    return data.data;
  },
  update: async (policyId: string, input: Partial<CreateRetryPolicyInput>): Promise<RetryPolicy> => {
    const { data } = await apiClient.patch(`/retry-policies/${policyId}`, input);
    return data.data;
  },
  delete: async (policyId: string): Promise<void> => {
    await apiClient.delete(`/retry-policies/${policyId}`);
  },
};
