import { IProjectRepository, ProjectWithMetrics } from '../../repositories/project.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { ConflictError, NotFoundError, AuthorizationError } from '../../utils/errors.js';

export interface CreateProjectInput {
  organizationId: string;
  name: string;
  description?: string | null;
  metadata?: Record<string, unknown> | null;
  userId: string;
}

export class CreateProjectUseCase {
  constructor(
    private readonly projectRepo: IProjectRepository,
    private readonly membershipRepo: IMembershipRepository,
  ) {}

  public async execute(input: CreateProjectInput): Promise<ProjectWithMetrics> {
    // Verify membership and role
    const membership = await this.membershipRepo.findByUserAndOrg(input.userId, input.organizationId);
    if (!membership) {
      throw new NotFoundError('Organization not found or you are not a member');
    }

    if (membership.role !== 'OWNER' && membership.role !== 'ADMIN') {
      throw new AuthorizationError('Only owners and admins can create projects');
    }

    // Generate unique slug
    const slug = input.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const existingProject = await this.projectRepo.findBySlug(input.organizationId, slug);
    if (existingProject) {
      throw new ConflictError('A project with this slug/name already exists in this organization');
    }

    return this.projectRepo.create({
      name: input.name,
      slug,
      description: input.description,
      metadata: input.metadata,
      organizationId: input.organizationId,
    });
  }
}
