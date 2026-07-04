import { IJobRepository } from '../../repositories/job.repository.js';
import { IProjectRepository } from '../../repositories/project.repository.js';
import { IQueueRepository } from '../../repositories/queue.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { IRetryPolicyRepository } from '../../repositories/retry-policy.repository.js';
import { NotFoundError, AuthorizationError, ValidationError } from '../../utils/errors.js';
import { Role, JobStatus, Job } from '@prisma/client';

export interface CreateJobUseCaseInput {
  queueId: string;
  userId: string;
  name: string;
  description?: string | null;
  payload: Record<string, unknown> | unknown;
  priority: number;
  delay: number;
  idempotencyKey?: string | null;
  tags?: string[];
  retryPolicyId?: string | null;
  metadata?: Record<string, unknown> | null;
}

export class CreateJobUseCase {
  constructor(
    private readonly jobRepo: IJobRepository,
    private readonly projectRepo: IProjectRepository,
    private readonly queueRepo: IQueueRepository,
    private readonly membershipRepo: IMembershipRepository,
    private readonly retryPolicyRepo: IRetryPolicyRepository,
  ) {}

  public async execute(input: CreateJobUseCaseInput): Promise<Job> {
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
      throw new AuthorizationError('Only owners and admins can create jobs');
    }

    if (input.idempotencyKey) {
      const existing = await this.jobRepo.findByIdempotencyKey(projectId, input.idempotencyKey);
      if (existing) {
        return existing;
      }
    }

    if (input.retryPolicyId) {
      const policy = await this.retryPolicyRepo.findById(input.retryPolicyId);
      if (!policy || policy.projectId !== projectId) {
        throw new ValidationError('Retry policy not found in this project');
      }
    }

    const runAt = new Date(Date.now() + input.delay);
    const status = input.delay > 0 ? JobStatus.SCHEDULED : JobStatus.QUEUED;

    return this.jobRepo.create({
      projectId,
      queueId: input.queueId,
      name: input.name,
      description: input.description,
      payload: input.payload,
      priority: input.priority,
      delay: input.delay,
      idempotencyKey: input.idempotencyKey,
      tags: input.tags,
      retryPolicyId: input.retryPolicyId,
      metadata: input.metadata,
      status,
      runAt,
    });
  }
}
