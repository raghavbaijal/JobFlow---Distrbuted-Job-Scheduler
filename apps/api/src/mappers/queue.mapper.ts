import { Queue } from '@prisma/client';
import { QueueDTO } from 'contracts';

export class QueueMapper {
  public static toDTO(queue: Queue): QueueDTO {
    return {
      id: queue.id,
      projectId: queue.projectId,
      name: queue.name,
      description: queue.description,
      concurrencyLimit: queue.concurrencyLimit,
      priority: queue.priority,
      maxRetries: queue.maxRetries,
      visibilityTimeout: queue.visibilityTimeout,
      pollingInterval: queue.pollingInterval,
      isDefault: queue.isDefault,
      state: queue.state,
      defaultRetryPolicyId: queue.defaultRetryPolicyId,
      metadata: queue.metadata ? (queue.metadata as Record<string, unknown>) : null,
      createdAt: queue.createdAt,
      updatedAt: queue.updatedAt,
    };
  }
}
