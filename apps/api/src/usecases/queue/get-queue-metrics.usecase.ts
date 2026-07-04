import { IQueueMetricsRepository } from '../../repositories/queue-metrics.repository.js';
import { IQueueRepository } from '../../repositories/queue.repository.js';
import { IProjectRepository } from '../../repositories/project.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { NotFoundError } from '../../utils/errors.js';
import { QueueMetricsDTO } from 'contracts';

export interface GetQueueMetricsUseCaseInput {
  queueId: string;
  userId: string;
}

export class GetQueueMetricsUseCase {
  constructor(
    private readonly metricsRepo: IQueueMetricsRepository,
    private readonly queueRepo: IQueueRepository,
    private readonly projectRepo: IProjectRepository,
    private readonly membershipRepo: IMembershipRepository,
  ) {}

  public async execute(input: GetQueueMetricsUseCaseInput): Promise<QueueMetricsDTO> {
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

    const metrics = await this.metricsRepo.getMetrics(input.queueId);
    if (!metrics) {
      throw new NotFoundError('Metrics could not be generated for this queue');
    }

    return metrics;
  }
}
