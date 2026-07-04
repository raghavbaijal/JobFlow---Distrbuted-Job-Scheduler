import { IRetryPolicyRepository } from '../../repositories/retry-policy.repository.js';
import { IProjectRepository } from '../../repositories/project.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { NotFoundError, AuthorizationError } from '../../utils/errors.js';
import { Role } from '@prisma/client';

export interface DeleteRetryPolicyUseCaseInput {
  policyId: string;
  userId: string;
}

export class DeleteRetryPolicyUseCase {
  constructor(
    private readonly retryPolicyRepo: IRetryPolicyRepository,
    private readonly projectRepo: IProjectRepository,
    private readonly membershipRepo: IMembershipRepository,
  ) {}

  public async execute(input: DeleteRetryPolicyUseCaseInput): Promise<void> {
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

    if (membership.role !== Role.OWNER) {
      throw new AuthorizationError('Only owners can delete retry policies');
    }

    await this.retryPolicyRepo.delete(input.policyId);
  }
}
