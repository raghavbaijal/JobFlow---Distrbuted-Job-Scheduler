import { IJobRepository } from '../../repositories/job.repository.js';
import { IProjectRepository } from '../../repositories/project.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { IJobExecutionRepository } from '../../repositories/job-execution.repository.js';
import { IJobLogRepository } from '../../repositories/job-log.repository.js';
import { NotFoundError } from '../../utils/errors.js';
import { JobExecution, JobLog } from '@prisma/client';

export interface GetJobHistoryUseCaseInput {
  jobId: string;
  userId: string;
}

export interface JobExecutionHistoryItem extends JobExecution {
  logs: JobLog[];
}

export class GetJobHistoryUseCase {
  constructor(
    private readonly jobRepo: IJobRepository,
    private readonly projectRepo: IProjectRepository,
    private readonly membershipRepo: IMembershipRepository,
    private readonly jobExecutionRepo: IJobExecutionRepository,
    private readonly jobLogRepo: IJobLogRepository,
  ) {}

  public async execute(input: GetJobHistoryUseCaseInput): Promise<JobExecutionHistoryItem[]> {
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

    const executions = await this.jobExecutionRepo.findByJobId(input.jobId);

    const historyItems: JobExecutionHistoryItem[] = [];
    for (const exec of executions) {
      const logs = await this.jobLogRepo.findByExecutionId(exec.id);
      historyItems.push({
        ...exec,
        logs,
      });
    }

    return historyItems;
  }
}
