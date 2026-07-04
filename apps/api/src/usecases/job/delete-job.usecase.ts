import { IJobRepository } from '../../repositories/job.repository.js';
import { IProjectRepository } from '../../repositories/project.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { NotFoundError, AuthorizationError } from '../../utils/errors.js';
import { Role } from '@prisma/client';

export interface DeleteJobUseCaseInput {
  jobId: string;
  userId: string;
}

export class DeleteJobUseCase {
  constructor(
    private readonly jobRepo: IJobRepository,
    private readonly projectRepo: IProjectRepository,
    private readonly membershipRepo: IMembershipRepository,
  ) {}

  public async execute(input: DeleteJobUseCaseInput): Promise<void> {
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

    if (membership.role !== Role.OWNER) {
      throw new AuthorizationError('Only owners can permanently delete jobs');
    }

    await this.jobRepo.delete(input.jobId);
  }
}
