import { JobLog } from '@prisma/client';
import { prisma } from 'database';

export interface IJobLogRepository {
  create(data: {
    jobExecutionId: string;
    level: string;
    message: string;
    timestamp?: Date;
  }): Promise<JobLog>;

  findByExecutionId(jobExecutionId: string): Promise<JobLog[]>;
}

export class PrismaJobLogRepository implements IJobLogRepository {
  public async create(data: {
    jobExecutionId: string;
    level: string;
    message: string;
    timestamp?: Date;
  }): Promise<JobLog> {
    return prisma.jobLog.create({
      data: {
        jobExecutionId: data.jobExecutionId,
        level: data.level,
        message: data.message,
        timestamp: data.timestamp || new Date(),
      },
    });
  }

  public async findByExecutionId(jobExecutionId: string): Promise<JobLog[]> {
    return prisma.jobLog.findMany({
      where: { jobExecutionId },
      orderBy: { timestamp: 'asc' },
    });
  }
}
