import { JobExecution, JobStatus } from '@prisma/client';
import { prisma } from 'database';

export interface IJobExecutionRepository {
  create(data: {
    jobId: string;
    workerId?: string | null;
    attempt: number;
    startedAt?: Date;
    status: JobStatus;
  }): Promise<JobExecution>;

  findById(id: string): Promise<JobExecution | null>;

  update(
    id: string,
    data: Partial<{
      finishedAt: Date | null;
      status: JobStatus;
      error: string | null;
    }>,
  ): Promise<JobExecution>;

  findByJobId(jobId: string): Promise<JobExecution[]>;
}

export class PrismaJobExecutionRepository implements IJobExecutionRepository {
  public async create(data: {
    jobId: string;
    workerId?: string | null;
    attempt: number;
    startedAt?: Date;
    status: JobStatus;
  }): Promise<JobExecution> {
    return prisma.jobExecution.create({
      data: {
        jobId: data.jobId,
        workerId: data.workerId || null,
        attempt: data.attempt,
        startedAt: data.startedAt || new Date(),
        status: data.status,
      },
    });
  }

  public async findById(id: string): Promise<JobExecution | null> {
    return prisma.jobExecution.findUnique({
      where: { id },
    });
  }

  public async update(
    id: string,
    data: Partial<{
      finishedAt: Date | null;
      status: JobStatus;
      error: string | null;
    }>,
  ): Promise<JobExecution> {
    return prisma.jobExecution.update({
      where: { id },
      data: {
        finishedAt: data.finishedAt,
        status: data.status,
        error: data.error,
      },
    });
  }

  public async findByJobId(jobId: string): Promise<JobExecution[]> {
    return prisma.jobExecution.findMany({
      where: { jobId },
      orderBy: { attempt: 'desc' },
    });
  }
}
