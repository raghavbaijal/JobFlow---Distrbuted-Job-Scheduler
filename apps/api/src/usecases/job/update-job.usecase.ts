import { IJobRepository } from '../../repositories/job.repository.js';
import { IProjectRepository } from '../../repositories/project.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { NotFoundError, AuthorizationError } from '../../utils/errors.js';
import { Role, Job } from '@prisma/client';

export interface UpdateJobUseCaseInput {
  jobId: string;
  userId: string;
  priority?: number;
  tags?: string[];
  metadata?: Record<string, unknown> | null;
}

export class UpdateJobUseCase {
  constructor(
    private readonly jobRepo: IJobRepository,
    private readonly projectRepo: IProjectRepository,
    private readonly membershipRepo: IMembershipRepository,
  ) {}

  public async execute(input: UpdateJobUseCaseInput): Promise<Job> {
    const job = await this.jobRepo.findById(input.jobId);
    if (!job) {
      throw new NotFoundError('Job not found');
    }

    const project = await this.projectRepo.findById(job.projectId);
    if (!project) {
      throw new NotFoundError('Project not found');
    }

    const membership = await this.membershipRepo.findByUserAndOrg(input.userId, project.organizationId);
    if (!membership) {
      throw new NotFoundError('Organization membership not found');
    }

    if (membership.role !== Role.OWNER && membership.role !== Role.ADMIN) {
      throw new AuthorizationError('Only owners and admins can update job configuration');
    }

    return this.jobRepo.update(input.jobId, {
      priority: input.priority,
      tags: input.tags,
      metadata: input.metadata,
    });
  }
}
