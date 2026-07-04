import { IProjectRepository } from '../../repositories/project.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { NotFoundError, AuthorizationError } from '../../utils/errors.js';

export interface DeleteProjectInput {
  projectId: string;
  organizationId: string;
  userId: string;
}

export class DeleteProjectUseCase {
  constructor(
    private readonly projectRepo: IProjectRepository,
    private readonly membershipRepo: IMembershipRepository,
  ) {}

  public async execute(input: DeleteProjectInput): Promise<void> {
    const project = await this.projectRepo.findById(input.projectId);
    if (!project || project.organizationId !== input.organizationId) {
      throw new NotFoundError('Project not found');
    }

    const membership = await this.membershipRepo.findByUserAndOrg(input.userId, input.organizationId);
    if (!membership) {
      throw new NotFoundError('Organization not found or you are not a member');
    }

    if (membership.role !== 'OWNER') {
      throw new AuthorizationError('Only owners can delete projects');
    }

    await this.projectRepo.softDelete(input.projectId);
  }
}
