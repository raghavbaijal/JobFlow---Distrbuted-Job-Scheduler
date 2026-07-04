import { IProjectRepository, ProjectWithMetrics } from '../../repositories/project.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { NotFoundError } from '../../utils/errors.js';

export interface GetProjectInput {
  projectId: string;
  organizationId: string;
  userId: string;
}

export class GetProjectUseCase {
  constructor(
    private readonly projectRepo: IProjectRepository,
    private readonly membershipRepo: IMembershipRepository,
  ) {}

  public async execute(input: GetProjectInput): Promise<ProjectWithMetrics> {
    const project = await this.projectRepo.findById(input.projectId);
    if (!project || project.organizationId !== input.organizationId) {
      throw new NotFoundError('Project not found');
    }

    const membership = await this.membershipRepo.findByUserAndOrg(input.userId, input.organizationId);
    if (!membership) {
      throw new NotFoundError('Organization not found or you are not a member');
    }

    return project;
  }
}
