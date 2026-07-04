import { RetryPolicy, BackoffType } from '@prisma/client';
import { prisma } from 'database';

export interface IRetryPolicyRepository {
  create(data: {
    projectId: string;
    name: string;
    maxAttempts: number;
    backoffType: BackoffType;
    backoffDelayMs: number;
    maxBackoffDelayMs: number;
    backoffMultiplier: number;
  }): Promise<RetryPolicy>;

  findById(id: string): Promise<RetryPolicy | null>;

  findByName(projectId: string, name: string): Promise<RetryPolicy | null>;

  update(
    id: string,
    data: Partial<{
      maxAttempts: number;
      backoffType: BackoffType;
      backoffDelayMs: number;
      maxBackoffDelayMs: number;
      backoffMultiplier: number;
    }>,
  ): Promise<RetryPolicy>;

  delete(id: string): Promise<void>;

  findAllByProjectId(projectId: string): Promise<RetryPolicy[]>;
}

export class PrismaRetryPolicyRepository implements IRetryPolicyRepository {
  public async create(data: {
    projectId: string;
    name: string;
    maxAttempts: number;
    backoffType: BackoffType;
    backoffDelayMs: number;
    maxBackoffDelayMs: number;
    backoffMultiplier: number;
  }): Promise<RetryPolicy> {
    return prisma.retryPolicy.create({
      data: {
        projectId: data.projectId,
        name: data.name,
        maxAttempts: data.maxAttempts,
        backoffType: data.backoffType,
        backoffDelayMs: data.backoffDelayMs,
        maxBackoffDelayMs: data.maxBackoffDelayMs,
        backoffMultiplier: data.backoffMultiplier,
      },
    });
  }

  public async findById(id: string): Promise<RetryPolicy | null> {
    return prisma.retryPolicy.findUnique({
      where: { id },
    });
  }

  public async findByName(projectId: string, name: string): Promise<RetryPolicy | null> {
    return prisma.retryPolicy.findUnique({
      where: {
        projectId_name: {
          projectId,
          name,
        },
      },
    });
  }

  public async update(
    id: string,
    data: Partial<{
      maxAttempts: number;
      backoffType: BackoffType;
      backoffDelayMs: number;
      maxBackoffDelayMs: number;
      backoffMultiplier: number;
    }>,
  ): Promise<RetryPolicy> {
    return prisma.retryPolicy.update({
      where: { id },
      data,
    });
  }

  public async delete(id: string): Promise<void> {
    await prisma.retryPolicy.delete({
      where: { id },
    });
  }

  public async findAllByProjectId(projectId: string): Promise<RetryPolicy[]> {
    return prisma.retryPolicy.findMany({
      where: { projectId },
      orderBy: { createdAt: 'desc' },
    });
  }
}
