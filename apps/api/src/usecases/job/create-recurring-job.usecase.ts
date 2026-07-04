import { ICronScheduleRepository } from '../../repositories/cron-schedule.repository.js';
import { IProjectRepository } from '../../repositories/project.repository.js';
import { IQueueRepository } from '../../repositories/queue.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { IJobRepository } from '../../repositories/job.repository.js';
import { NotFoundError, AuthorizationError, ConflictError, ValidationError } from '../../utils/errors.js';
import { Role, JobStatus, CronSchedule } from '@prisma/client';
import { CronExpressionParser } from 'cron-parser';

export interface CreateRecurringJobUseCaseInput {
  queueId: string;
  userId: string;
  name: string;
  cronExpression: string;
  payload: Record<string, unknown> | unknown;
}

export class CreateRecurringJobUseCase {
  constructor(
    private readonly cronScheduleRepo: ICronScheduleRepository,
    private readonly projectRepo: IProjectRepository,
    private readonly queueRepo: IQueueRepository,
    private readonly membershipRepo: IMembershipRepository,
    private readonly jobRepo: IJobRepository,
  ) {}

  public async execute(input: CreateRecurringJobUseCaseInput): Promise<CronSchedule> {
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

    if (membership.role !== Role.OWNER && membership.role !== Role.ADMIN) {
      throw new AuthorizationError('Only owners and admins can create recurring jobs');
    }

    // Validate cron expression
    let nextRunAt: Date;
    try {
      const interval = CronExpressionParser.parse(input.cronExpression);
      nextRunAt = interval.next().toDate();
    } catch (err) {
      throw new ValidationError('Invalid cron expression format');
    }

    // Check unique name in project
    const existing = await this.cronScheduleRepo.findByName(projectId, input.name);
    if (existing) {
      throw new ConflictError(`Recurring schedule with name "${input.name}" already exists in this project`);
    }

    // Create CronSchedule
    const schedule = await this.cronScheduleRepo.create({
      projectId,
      queueId: input.queueId,
      name: input.name,
      cronExpression: input.cronExpression,
      nextRunAt,
      payload: input.payload,
    });

    // Schedule the first job instance
    await this.jobRepo.create({
      projectId,
      queueId: input.queueId,
      cronScheduleId: schedule.id,
      name: `${input.name}-execution-${nextRunAt.getTime()}`,
      priority: 0,
      payload: input.payload,
      delay: 0,
      status: JobStatus.SCHEDULED,
      runAt: nextRunAt,
    });

    return schedule;
  }
}
