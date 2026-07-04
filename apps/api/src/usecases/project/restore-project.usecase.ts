import { IProjectRepository, ProjectWithMetrics } from '../../repositories/project.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { NotFoundError, AuthorizationError } from '../../utils/errors.js';
import { ProjectStatus } from '@prisma/client';

export interface RestoreProjectInput {
  projectId: string;
  organizationId: string;
  userId: string;
}

export class RestoreProjectUseCase {
  constructor(
    private readonly projectRepo: IProjectRepository,
    private readonly membershipRepo: IMembershipRepository,
  ) {}

  public async execute(input: RestoreProjectInput): Promise<ProjectWithMetrics> {
    const project = await this.projectRepo.findById(input.projectId);
    if (!project || project.organizationId !== input.organizationId) {
      throw new NotFoundError('Project not found');
    }

    const membership = await this.membershipRepo.findByUserAndOrg(input.userId, input.organizationId);
    if (!membership) {
      throw new NotFoundError('Organization not found or you are not a member');
    }

    if (membership.role !== 'OWNER') {
      throw new AuthorizationError('Only owners can restore projects');
    }

    return this.projectRepo.update(input.projectId, { status: ProjectStatus.ACTIVE });
  }
}
