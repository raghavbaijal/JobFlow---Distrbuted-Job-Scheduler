import { IWorkerRepository } from '../../repositories/worker.repository.js';
import { IProjectRepository } from '../../repositories/project.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { NotFoundError, AuthorizationError } from '../../utils/errors.js';
import { Worker, WorkerStatus } from '@prisma/client';

export interface ListWorkersInput {
  projectId: string;
  userId: string;
  page: number;
  limit: number;
  status?: WorkerStatus;
}

export class ListWorkersUseCase {
  constructor(
    private readonly workerRepo: IWorkerRepository,
    private readonly projectRepo: IProjectRepository,
    private readonly membershipRepo: IMembershipRepository,
  ) {}

  public async execute(input: ListWorkersInput): Promise<{ items: Worker[]; total: number }> {
    const project = await this.projectRepo.findById(input.projectId);
    if (!project) {
      throw new NotFoundError('Project not found');
    }

    const membership = await this.membershipRepo.findByUserAndOrg(input.userId, project.organizationId);
    if (!membership) {
      throw new AuthorizationError('You do not have access to this project');
    }

    return this.workerRepo.findAll({
      projectId: input.projectId,
      page: input.page,
      limit: input.limit,
      status: input.status,
    });
  }
}
