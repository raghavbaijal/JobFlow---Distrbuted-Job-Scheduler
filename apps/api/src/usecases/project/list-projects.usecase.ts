import { IProjectRepository, ProjectWithMetrics } from '../../repositories/project.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { NotFoundError } from '../../utils/errors.js';
import { ProjectStatus } from '@prisma/client';

export interface ListProjectsInput {
  organizationId: string;
  userId: string;
  page: number;
  limit: number;
  search?: string;
  status?: ProjectStatus;
  sortBy: 'name' | 'createdAt' | 'updatedAt';
  sortOrder: 'asc' | 'desc';
}

export interface ListProjectsResult {
  items: ProjectWithMetrics[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export class ListProjectsUseCase {
  constructor(
    private readonly projectRepo: IProjectRepository,
    private readonly membershipRepo: IMembershipRepository,
  ) {}

  public async execute(input: ListProjectsInput): Promise<ListProjectsResult> {
    const membership = await this.membershipRepo.findByUserAndOrg(input.userId, input.organizationId);
    if (!membership) {
      throw new NotFoundError('Organization not found or you are not a member');
    }

    const { items, total } = await this.projectRepo.findAll({
      organizationId: input.organizationId,
      page: input.page,
      limit: input.limit,
      search: input.search,
      status: input.status,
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
