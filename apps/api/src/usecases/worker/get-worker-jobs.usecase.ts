import { IWorkerRepository } from '../../repositories/worker.repository.js';
import { IProjectRepository } from '../../repositories/project.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { NotFoundError, AuthorizationError } from '../../utils/errors.js';
import { Job } from '@prisma/client';

export interface GetWorkerJobsInput {
  workerId: string;
  userId: string;
}

export class GetWorkerJobsUseCase {
  constructor(
    private readonly workerRepo: IWorkerRepository,
    private readonly projectRepo: IProjectRepository,
    private readonly membershipRepo: IMembershipRepository,
  ) {}

  public async execute(input: GetWorkerJobsInput): Promise<Job[]> {
    const worker = await this.workerRepo.findById(input.workerId);
    if (!worker) {
      throw new NotFoundError('Worker not found');
    }

    const project = await this.projectRepo.findById(worker.projectId);
    if (!project) {
      throw new NotFoundError('Project not found');
    }

    const membership = await this.membershipRepo.findByUserAndOrg(input.userId, project.organizationId);
    if (!membership) {
      throw new AuthorizationError('You do not have access to this project');
    }

    return this.workerRepo.findActiveJobsByWorkerId(input.workerId);
  }
}
