import { WorkerHeartbeat, Prisma } from '@prisma/client';
import { prisma } from 'database';

export interface IWorkerHeartbeatRepository {
  create(data: {
    workerId: string;
    cpuUsage?: number | null;
    memoryUsage?: number | null;
    activeJobs: number;
    metadata?: Record<string, unknown> | null;
  }): Promise<WorkerHeartbeat>;

  findHistory(workerId: string, limit?: number): Promise<WorkerHeartbeat[]>;
}

export class PrismaWorkerHeartbeatRepository implements IWorkerHeartbeatRepository {
  public async create(data: {
    workerId: string;
    cpuUsage?: number | null;
    memoryUsage?: number | null;
    activeJobs: number;
    metadata?: Record<string, unknown> | null;
  }): Promise<WorkerHeartbeat> {
    return prisma.workerHeartbeat.create({
      data: {
        workerId: data.workerId,
        cpuUsage: data.cpuUsage ?? null,
        memoryUsage: data.memoryUsage ?? null,
        activeJobs: data.activeJobs,
        metadata: (data.metadata as Prisma.InputJsonValue) ?? Prisma.DbNull,
        heartbeatAt: new Date(),
      },
    });
  }

  public async findHistory(workerId: string, limit = 50): Promise<WorkerHeartbeat[]> {
    return prisma.workerHeartbeat.findMany({
      where: { workerId },
      orderBy: { heartbeatAt: 'desc' },
      take: limit,
    });
  }
}
