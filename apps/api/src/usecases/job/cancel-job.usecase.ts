import { IJobRepository } from '../../repositories/job.repository.js';
import { IProjectRepository } from '../../repositories/project.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { NotFoundError, AuthorizationError, ValidationError } from '../../utils/errors.js';
import { Role, JobStatus, Job } from '@prisma/client';

export interface CancelJobUseCaseInput {
  jobId: string;
  userId: string;
}

export class CancelJobUseCase {
  constructor(
    private readonly jobRepo: IJobRepository,
    private readonly projectRepo: IProjectRepository,
    private readonly membershipRepo: IMembershipRepository,
  ) {}

  public async execute(input: CancelJobUseCaseInput): Promise<Job> {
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
      throw new AuthorizationError('Only owners and admins can cancel jobs');
    }

    if (
      job.status === JobStatus.COMPLETED ||
      job.status === JobStatus.FAILED ||
      job.status === JobStatus.CANCELLED ||
      job.status === JobStatus.DEAD_LETTER
    ) {
      throw new ValidationError(`Cannot cancel a job that is already in ${job.status} state`);
    }

    return this.jobRepo.update(input.jobId, {
      status: JobStatus.CANCELLED,
    });
  }
}
