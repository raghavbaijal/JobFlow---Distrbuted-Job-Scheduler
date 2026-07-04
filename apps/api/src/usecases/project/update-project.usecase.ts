import { IProjectRepository, ProjectWithMetrics } from '../../repositories/project.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { ConflictError, NotFoundError, AuthorizationError } from '../../utils/errors.js';
import { ProjectStatus } from '@prisma/client';

export interface UpdateProjectInput {
  projectId: string;
  organizationId: string;
  userId: string;
  name?: string;
  description?: string | null;
  metadata?: Record<string, unknown> | null;
}

export class UpdateProjectUseCase {
  constructor(
    private readonly projectRepo: IProjectRepository,
    private readonly membershipRepo: IMembershipRepository,
  ) {}

  public async execute(input: UpdateProjectInput): Promise<ProjectWithMetrics> {
    const project = await this.projectRepo.findById(input.projectId);
    if (!project || project.organizationId !== input.organizationId) {
      throw new NotFoundError('Project not found');
    }

    const membership = await this.membershipRepo.findByUserAndOrg(input.userId, input.organizationId);
    if (!membership) {
      throw new NotFoundError('Organization not found or you are not a member');
    }

    if (membership.role !== 'OWNER' && membership.role !== 'ADMIN') {
      throw new AuthorizationError('Only owners and admins can update projects');
    }

    const updateData: Partial<{
      name: string;
      slug: string;
      description: string | null;
      metadata: Record<string, unknown> | null;
      status: ProjectStatus;
    }> = {};

    if (input.name !== undefined) {
      const newSlug = input.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

      if (newSlug !== project.slug) {
        const existing = await this.projectRepo.findBySlug(input.organizationId, newSlug);
        if (existing) {
          throw new ConflictError('A project with this slug/name already exists in this organization');
        }
      }
      updateData.name = input.name;
      updateData.slug = newSlug;
    }

    if (input.description !== undefined) {
      updateData.description = input.description;
    }

    if (input.metadata !== undefined) {
      updateData.metadata = input.metadata;
    }

    return this.projectRepo.update(input.projectId, updateData);
  }
}
