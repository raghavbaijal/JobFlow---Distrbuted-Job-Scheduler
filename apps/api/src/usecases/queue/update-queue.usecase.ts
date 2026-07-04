import { IQueueRepository } from '../../repositories/queue.repository.js';
import { IProjectRepository } from '../../repositories/project.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { IRetryPolicyRepository } from '../../repositories/retry-policy.repository.js';
import { NotFoundError, AuthorizationError, ValidationError } from '../../utils/errors.js';
import { Queue, QueueState, Role } from '@prisma/client';

export interface UpdateQueueUseCaseInput {
  queueId: string;
  userId: string;
  description?: string | null;
  concurrencyLimit?: number;
  priority?: number;
  maxRetries?: number;
  visibilityTimeout?: number;
  pollingInterval?: number;
  isDefault?: boolean;
  state?: QueueState;
  defaultRetryPolicyId?: string | null;
  metadata?: Record<string, unknown> | null;
}

export class UpdateQueueUseCase {
  constructor(
    private readonly queueRepo: IQueueRepository,
    private readonly projectRepo: IProjectRepository,
    private readonly membershipRepo: IMembershipRepository,
    private readonly retryPolicyRepo: IRetryPolicyRepository,
  ) {}

  public async execute(input: UpdateQueueUseCaseInput): Promise<Queue> {
    const queue = await this.queueRepo.findById(input.queueId);
    if (!queue) {
      throw new NotFoundError('Queue not found');
    }

    const project = await this.projectRepo.findById(queue.projectId);
    if (!project) {
      throw new NotFoundError('Project associated with queue not found');
    }

    const membership = await this.membershipRepo.findByUserAndOrg(input.userId, project.organizationId);
    if (!membership) {
      throw new NotFoundError('Organization not found or you are not a member');
    }

    if (membership.role !== Role.OWNER && membership.role !== Role.ADMIN) {
      throw new AuthorizationError('Only owners and admins can update queues');
    }

    // Validate defaultRetryPolicyId if provided
    if (input.defaultRetryPolicyId) {
      const policy = await this.retryPolicyRepo.findById(input.defaultRetryPolicyId);
      if (!policy || policy.projectId !== queue.projectId) {
        throw new ValidationError('The specified default retry policy does not exist in this project');
      }
    }

    const updateData: Partial<{
      description: string | null;
      concurrencyLimit: number;
      priority: number;
      maxRetries: number;
      visibilityTimeout: number;
      pollingInterval: number;
      isDefault: boolean;
      state: QueueState;
      defaultRetryPolicyId: string | null;
      metadata: Record<string, unknown> | null;
    }> = {};

    if (input.description !== undefined) {
      updateData.description = input.description;
    }
    if (input.concurrencyLimit !== undefined) {
      updateData.concurrencyLimit = input.concurrencyLimit;
    }
    if (input.priority !== undefined) {
      updateData.priority = input.priority;
    }
    if (input.maxRetries !== undefined) {
      updateData.maxRetries = input.maxRetries;
    }
    if (input.visibilityTimeout !== undefined) {
      updateData.visibilityTimeout = input.visibilityTimeout;
    }
    if (input.pollingInterval !== undefined) {
      updateData.pollingInterval = input.pollingInterval;
    }
    if (input.isDefault !== undefined) {
      updateData.isDefault = input.isDefault;
    }
    if (input.state !== undefined) {
      updateData.state = input.state;
    }
    if (input.defaultRetryPolicyId !== undefined) {
      updateData.defaultRetryPolicyId = input.defaultRetryPolicyId;
    }
    if (input.metadata !== undefined) {
      updateData.metadata = input.metadata;
    }

    return this.queueRepo.update(input.queueId, updateData);
  }
}
