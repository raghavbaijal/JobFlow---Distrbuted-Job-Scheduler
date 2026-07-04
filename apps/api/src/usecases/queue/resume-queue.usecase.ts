import { IQueueRepository } from '../../repositories/queue.repository.js';
import { IProjectRepository } from '../../repositories/project.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { NotFoundError, AuthorizationError } from '../../utils/errors.js';
import { Queue, QueueState, Role } from '@prisma/client';

export interface ResumeQueueUseCaseInput {
  queueId: string;
  userId: string;
}

export class ResumeQueueUseCase {
  constructor(
    private readonly queueRepo: IQueueRepository,
    private readonly projectRepo: IProjectRepository,
    private readonly membershipRepo: IMembershipRepository,
  ) {}

  public async execute(input: ResumeQueueUseCaseInput): Promise<Queue> {
    const queue = await this.queueRepo.findById(input.queueId);
    if (!queue) {
      throw new NotFoundError('Queue not found');
    }

    const project = await this.projectRepo.findById(queue.projectId);
    if (!project) {
      throw new NotFoundError('Project associated with queue not found');
    }

    const membership = await this.membershipRepo.findByUserAndOrg(input.userId, project.organizationId);
    if (!membership) {
      throw new NotFoundError('Organization not found or you are not a member');
    }

    if (membership.role !== Role.OWNER && membership.role !== Role.ADMIN) {
      throw new AuthorizationError('Only owners and admins can resume queues');
    }

    return this.queueRepo.update(input.queueId, { state: QueueState.ACTIVE });
  }
}
