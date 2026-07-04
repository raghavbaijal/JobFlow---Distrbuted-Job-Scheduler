import { IJobRepository } from '../../repositories/job.repository.js';
import { IProjectRepository } from '../../repositories/project.repository.js';
import { IQueueRepository } from '../../repositories/queue.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { NotFoundError } from '../../utils/errors.js';
import { Job, JobStatus } from '@prisma/client';

export interface ListJobsUseCaseInput {
  queueId: string;
  userId: string;
  page: number;
  limit: number;
  search?: string;
  status?: JobStatus;
  batchId?: string;
  tags?: string[];
  sortBy: 'name' | 'priority' | 'runAt' | 'createdAt' | 'updatedAt';
  sortOrder: 'asc' | 'desc';
}

export class ListJobsUseCase {
  constructor(
    private readonly jobRepo: IJobRepository,
    private readonly projectRepo: IProjectRepository,
    private readonly queueRepo: IQueueRepository,
    private readonly membershipRepo: IMembershipRepository,
  ) {}

  public async execute(input: ListJobsUseCaseInput): Promise<{ items: Job[]; total: number }> {
    const queue = await this.queueRepo.findById(input.queueId);
    if (!queue) {
      throw new NotFoundError('Queue not found');
    }

    const projectId = queue.projectId;

    const project = await this.projectRepo.findById(projectId);
    if (!project) {
      throw new NotFoundError('Project not found');
    }

    const membership = await this.membershipRepo.findByUserAndOrg(input.userId, project.organizationId);
    if (!membership) {
      throw new NotFoundError('Organization membership not found');
    }

    return this.jobRepo.findAll({
      queueId: input.queueId,
      page: input.page,
      limit: input.limit,
      search: input.search,
      status: input.status,
      batchId: input.batchId,
      tags: input.tags,
      sortBy: input.sortBy,
      sortOrder: input.sortOrder,
    });
  }
}
