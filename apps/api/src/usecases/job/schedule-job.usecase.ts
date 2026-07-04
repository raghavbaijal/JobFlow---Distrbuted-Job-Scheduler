import { IJobRepository } from '../../repositories/job.repository.js';
import { IProjectRepository } from '../../repositories/project.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { NotFoundError, AuthorizationError, ValidationError } from '../../utils/errors.js';
import { Role, JobStatus, Job } from '@prisma/client';

export interface ScheduleJobUseCaseInput {
  jobId: string;
  userId: string;
  runAt: Date;
}

export class ScheduleJobUseCase {
  constructor(
    private readonly jobRepo: IJobRepository,
    private readonly projectRepo: IProjectRepository,
    private readonly membershipRepo: IMembershipRepository,
  ) {}

  public async execute(input: ScheduleJobUseCaseInput): Promise<Job> {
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
      throw new AuthorizationError('Only owners and admins can schedule jobs');
    }

    if (input.runAt.getTime() < Date.now() - 10000) {
      throw new ValidationError('Cannot schedule a job in the past');
    }

    const status = input.runAt.getTime() > Date.now() ? JobStatus.SCHEDULED : JobStatus.QUEUED;

    return this.jobRepo.update(input.jobId, {
      runAt: input.runAt,
      status,
    });
  }
}
