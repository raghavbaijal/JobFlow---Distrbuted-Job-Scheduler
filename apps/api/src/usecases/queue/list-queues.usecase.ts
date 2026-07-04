import { IQueueRepository } from '../../repositories/queue.repository.js';
import { IProjectRepository } from '../../repositories/project.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { NotFoundError } from '../../utils/errors.js';
import { Queue, QueueState } from '@prisma/client';

export interface ListQueuesUseCaseInput {
  projectId: string;
  userId: string;
  page: number;
  limit: number;
  search?: string;
  state?: QueueState;
  sortBy: 'name' | 'priority' | 'createdAt' | 'updatedAt';
  sortOrder: 'asc' | 'desc';
}

export interface ListQueuesResult {
  items: Queue[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export class ListQueuesUseCase {
  constructor(
    private readonly queueRepo: IQueueRepository,
    private readonly projectRepo: IProjectRepository,
    private readonly membershipRepo: IMembershipRepository,
  ) {}

  public async execute(input: ListQueuesUseCaseInput): Promise<ListQueuesResult> {
    const project = await this.projectRepo.findById(input.projectId);
    if (!project) {
      throw new NotFoundError('Project not found');
    }

    const membership = await this.membershipRepo.findByUserAndOrg(input.userId, project.organizationId);
    if (!membership) {
      throw new NotFoundError('Organization not found or you are not a member');
    }

    const { items, total } = await this.queueRepo.findAll({
      projectId: input.projectId,
      page: input.page,
      limit: input.limit,
      search: input.search,
      state: input.state,
      sortBy: input.sortBy,
      sortOrder: input.sortOrder,
    });

    const totalPages = Math.ceil(total / input.limit);

    return {
      items,
      total,
      page: input.page,
      limit: input.limit,
      totalPages,
    };
  }
}
