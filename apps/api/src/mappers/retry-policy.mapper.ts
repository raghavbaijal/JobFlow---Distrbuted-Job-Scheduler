import { RetryPolicy } from '@prisma/client';
import { RetryPolicyDTO } from 'contracts';

export class RetryPolicyMapper {
  public static toDTO(policy: RetryPolicy): RetryPolicyDTO {
    return {
      id: policy.id,
      projectId: policy.projectId,
      name: policy.name,
      maxAttempts: policy.maxAttempts,
      backoffType: policy.backoffType,
      backoffDelayMs: policy.backoffDelayMs,
      maxBackoffDelayMs: policy.maxBackoffDelayMs,
      backoffMultiplier: policy.backoffMultiplier,
      createdAt: policy.createdAt,
      updatedAt: policy.updatedAt,
    };
  }
}
