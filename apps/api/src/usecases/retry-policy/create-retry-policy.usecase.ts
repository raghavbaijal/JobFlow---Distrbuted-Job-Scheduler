import { IRetryPolicyRepository } from '../../repositories/retry-policy.repository.js';
import { IProjectRepository } from '../../repositories/project.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { ConflictError, NotFoundError, AuthorizationError, ValidationError } from '../../utils/errors.js';
import { RetryPolicy, BackoffType, Role } from '@prisma/client';

export interface CreateRetryPolicyUseCaseInput {
  projectId: string;
  name: string;
  maxAttempts: number;
  backoffType: BackoffType;
  backoffDelayMs: number;
  maxBackoffDelayMs: number;
  backoffMultiplier: number;
  userId: string;
}

export class CreateRetryPolicyUseCase {
  constructor(
    private readonly retryPolicyRepo: IRetryPolicyRepository,
    private readonly projectRepo: IProjectRepository,
    private readonly membershipRepo: IMembershipRepository,
  ) {}

  public async execute(input: CreateRetryPolicyUseCaseInput): Promise<RetryPolicy> {
    const project = await this.projectRepo.findById(input.projectId);
    if (!project) {
      throw new NotFoundError('Project not found');
    }

    const membership = await this.membershipRepo.findByUserAndOrg(input.userId, project.organizationId);
    if (!membership) {
      throw new NotFoundError('Organization not found or you are not a member');
    }

    if (membership.role !== Role.OWNER && membership.role !== Role.ADMIN) {
      throw new AuthorizationError('Only owners and admins can create retry policies');
    }

    // Additional configuration validation logic
    if (input.backoffDelayMs > input.maxBackoffDelayMs) {
      throw new ValidationError('Initial backoff delay cannot exceed maximum backoff delay');
    }

    const existing = await this.retryPolicyRepo.findByName(input.projectId, input.name);
    if (existing) {
      throw new ConflictError(`Retry policy with name "${input.name}" already exists in this project`);
    }

    return this.retryPolicyRepo.create({
      projectId: input.projectId,
      name: input.name,
      maxAttempts: input.maxAttempts,
      backoffType: input.backoffType,
      backoffDelayMs: input.backoffDelayMs,
      maxBackoffDelayMs: input.maxBackoffDelayMs,
      backoffMultiplier: input.backoffMultiplier,
    });
  }
}
