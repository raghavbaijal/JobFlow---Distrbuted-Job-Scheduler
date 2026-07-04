import { IRetryPolicyRepository } from '../../repositories/retry-policy.repository.js';
import { IProjectRepository } from '../../repositories/project.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { NotFoundError, AuthorizationError, ValidationError } from '../../utils/errors.js';
import { RetryPolicy, BackoffType, Role } from '@prisma/client';

export interface UpdateRetryPolicyUseCaseInput {
  policyId: string;
  userId: string;
  maxAttempts?: number;
  backoffType?: BackoffType;
  backoffDelayMs?: number;
  maxBackoffDelayMs?: number;
  backoffMultiplier?: number;
}

export class UpdateRetryPolicyUseCase {
  constructor(
    private readonly retryPolicyRepo: IRetryPolicyRepository,
    private readonly projectRepo: IProjectRepository,
    private readonly membershipRepo: IMembershipRepository,
  ) {}

  public async execute(input: UpdateRetryPolicyUseCaseInput): Promise<RetryPolicy> {
    const policy = await this.retryPolicyRepo.findById(input.policyId);
    if (!policy) {
      throw new NotFoundError('Retry policy not found');
    }

    const project = await this.projectRepo.findById(policy.projectId);
    if (!project) {
      throw new NotFoundError('Project associated with retry policy not found');
    }

    const membership = await this.membershipRepo.findByUserAndOrg(input.userId, project.organizationId);
    if (!membership) {
      throw new NotFoundError('Organization not found or you are not a member');
    }

    if (membership.role !== Role.OWNER && membership.role !== Role.ADMIN) {
      throw new AuthorizationError('Only owners and admins can update retry policies');
    }

    // Delayed bounds validations
    const nextDelay = input.backoffDelayMs !== undefined ? input.backoffDelayMs : policy.backoffDelayMs;
    const nextMaxDelay = input.maxBackoffDelayMs !== undefined ? input.maxBackoffDelayMs : policy.maxBackoffDelayMs;

    if (nextDelay > nextMaxDelay) {
      throw new ValidationError('Initial backoff delay cannot exceed maximum backoff delay');
    }

    const updateData: Partial<{
      maxAttempts: number;
      backoffType: BackoffType;
      backoffDelayMs: number;
      maxBackoffDelayMs: number;
      backoffMultiplier: number;
    }> = {};

    if (input.maxAttempts !== undefined) {
      updateData.maxAttempts = input.maxAttempts;
    }
    if (input.backoffType !== undefined) {
      updateData.backoffType = input.backoffType;
    }
    if (input.backoffDelayMs !== undefined) {
      updateData.backoffDelayMs = input.backoffDelayMs;
    }
    if (input.maxBackoffDelayMs !== undefined) {
      updateData.maxBackoffDelayMs = input.maxBackoffDelayMs;
    }
    if (input.backoffMultiplier !== undefined) {
      updateData.backoffMultiplier = input.backoffMultiplier;
    }

    return this.retryPolicyRepo.update(input.policyId, updateData);
  }
}
