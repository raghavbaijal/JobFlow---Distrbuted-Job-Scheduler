import { Worker, WorkerStatus, Job, Prisma } from '@prisma/client';
import { prisma } from 'database';

export interface IWorkerRepository {
  register(data: {
    id?: string;
    projectId: string;
    name: string;
    ipAddress: string;
  }): Promise<Worker>;

  updateHeartbeat(id: string, date?: Date): Promise<Worker>;

  updateStatus(id: string, status: WorkerStatus): Promise<Worker>;

  findById(id: string): Promise<Worker | null>;

  findAll(params: {
    projectId?: string;
    page: number;
    limit: number;
    status?: WorkerStatus;
  }): Promise<{ items: Worker[]; total: number }>;

  findActiveJobsByWorkerId(id: string): Promise<Job[]>;

  delete(id: string): Promise<void>;
}

export class PrismaWorkerRepository implements IWorkerRepository {
  public async register(data: {
    id?: string;
    projectId: string;
    name: string;
    ipAddress: string;
  }): Promise<Worker> {
    return prisma.worker.create({
      data: {
        id: data.id,
        projectId: data.projectId,
        name: data.name,
        ipAddress: data.ipAddress,
        status: WorkerStatus.ACTIVE,
        lastHeartbeatAt: new Date(),
      },
    });
  }

  public async updateHeartbeat(id: string, date: Date = new Date()): Promise<Worker> {
    return prisma.worker.update({
      where: { id },
      data: {
        lastHeartbeatAt: date,
      },
    });
  }

  public async updateStatus(id: string, status: WorkerStatus): Promise<Worker> {
    return prisma.worker.update({
      where: { id },
      data: {
        status,
      },
    });
  }

  public async findById(id: string): Promise<Worker | null> {
    return prisma.worker.findUnique({
      where: { id },
    });
  }

  public async findAll(params: {
    projectId?: string;
    page: number;
    limit: number;
    status?: WorkerStatus;
  }): Promise<{ items: Worker[]; total: number }> {
    const whereClause: Prisma.WorkerWhereInput = {};

    if (params.projectId) {
      whereClause.projectId = params.projectId;
    }
    if (params.status) {
      whereClause.status = params.status;
    }

    const [items, total] = await Promise.all([
      prisma.worker.findMany({
        where: whereClause,
        orderBy: { lastHeartbeatAt: 'desc' },
        skip: (params.page - 1) * params.limit,
        take: params.limit,
      }),
      prisma.worker.count({
        where: whereClause,
      }),
    ]);

    return { items, total };
  }

  public async findActiveJobsByWorkerId(id: string): Promise<Job[]> {
    return prisma.job.findMany({
      where: {
        lastWorkerId: id,
        status: 'RUNNING',
      },
      orderBy: { runAt: 'asc' },
    });
  }

  public async delete(id: string): Promise<void> {
    await prisma.worker.delete({
      where: { id },
    });
  }
}
