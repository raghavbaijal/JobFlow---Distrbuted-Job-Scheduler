import { IQueueRepository } from '../../repositories/queue.repository.js';
import { IProjectRepository } from '../../repositories/project.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { IRetryPolicyRepository } from '../../repositories/retry-policy.repository.js';
import { ConflictError, NotFoundError, AuthorizationError, ValidationError } from '../../utils/errors.js';
import { Queue, Role } from '@prisma/client';

export interface CreateQueueUseCaseInput {
  projectId: string;
  name: string;
  description?: string | null;
  concurrencyLimit?: number;
  priority?: number;
  maxRetries?: number;
  visibilityTimeout?: number;
  pollingInterval?: number;
  isDefault?: boolean;
  defaultRetryPolicyId?: string | null;
  metadata?: Record<string, unknown> | null;
  userId: string;
}

export class CreateQueueUseCase {
  constructor(
    private readonly queueRepo: IQueueRepository,
    private readonly projectRepo: IProjectRepository,
    private readonly membershipRepo: IMembershipRepository,
    private readonly retryPolicyRepo: IRetryPolicyRepository,
  ) {}

  public async execute(input: CreateQueueUseCaseInput): Promise<Queue> {
    // 1. Resolve project
    const project = await this.projectRepo.findById(input.projectId);
    if (!project) {
      throw new NotFoundError('Project not found');
    }

    // 2. Enforce RBAC
    const membership = await this.membershipRepo.findByUserAndOrg(input.userId, project.organizationId);
    if (!membership) {
      throw new NotFoundError('Organization not found or you are not a member');
    }

    if (membership.role !== Role.OWNER && membership.role !== Role.ADMIN) {
      throw new AuthorizationError('Only owners and admins can create queues');
    }

    // 3. Validate unique queue name in project
    const existing = await this.queueRepo.findByName(input.projectId, input.name);
    if (existing) {
      throw new ConflictError(`Queue with name "${input.name}" already exists in this project`);
    }

    // 4. Validate defaultRetryPolicyId if provided
    if (input.defaultRetryPolicyId) {
      const policy = await this.retryPolicyRepo.findById(input.defaultRetryPolicyId);
      if (!policy || policy.projectId !== input.projectId) {
        throw new ValidationError('The specified default retry policy does not exist in this project');
      }
    }

    // 5. Create
    return this.queueRepo.create({
      projectId: input.projectId,
      name: input.name,
      description: input.description,
      concurrencyLimit: input.concurrencyLimit ?? 10,
      priority: input.priority ?? 0,
      maxRetries: input.maxRetries ?? 3,
      visibilityTimeout: input.visibilityTimeout ?? 30,
      pollingInterval: input.pollingInterval ?? 1000,
      isDefault: input.isDefault ?? false,
      defaultRetryPolicyId: input.defaultRetryPolicyId,
      metadata: input.metadata,
    });
  }
}
