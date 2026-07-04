import { IProjectRepository, ProjectWithMetrics } from '../../repositories/project.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { NotFoundError, AuthorizationError } from '../../utils/errors.js';
import { ProjectStatus } from '@prisma/client';

export interface ArchiveProjectInput {
  projectId: string;
  organizationId: string;
  userId: string;
}

export class ArchiveProjectUseCase {
  constructor(
    private readonly projectRepo: IProjectRepository,
    private readonly membershipRepo: IMembershipRepository,
  ) {}

  public async execute(input: ArchiveProjectInput): Promise<ProjectWithMetrics> {
    const project = await this.projectRepo.findById(input.projectId);
    if (!project || project.organizationId !== input.organizationId) {
      throw new NotFoundError('Project not found');
    }

    const membership = await this.membershipRepo.findByUserAndOrg(input.userId, input.organizationId);
    if (!membership) {
      throw new NotFoundError('Organization not found or you are not a member');
    }

    if (membership.role !== 'OWNER' && membership.role !== 'ADMIN') {
      throw new AuthorizationError('Only owners and admins can archive projects');
    }

    return this.projectRepo.update(input.projectId, { status: ProjectStatus.ARCHIVED });
  }
}
