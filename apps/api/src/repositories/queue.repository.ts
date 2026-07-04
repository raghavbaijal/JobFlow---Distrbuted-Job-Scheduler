import { Queue, QueueState, Prisma } from '@prisma/client';
import { prisma } from 'database';

// ─── Future Scheduler Compatibility Abstractions ───────────────────────────

export interface IDelayedJobPayload {
  runAt: Date;
}

export interface IRecurringJobPayload {
  cronExpression: string;
  nextRunAt: Date;
}

export interface IBatchJobPayload {
  batchId: string;
  jobIds: string[];
}

// ─── Repository Interface ──────────────────────────────────────────────────

export interface IQueueRepository {
  create(data: {
    projectId: string;
    name: string;
    description?: string | null;
    concurrencyLimit: number;
    priority: number;
    maxRetries: number;
    visibilityTimeout: number;
    pollingInterval: number;
    isDefault: boolean;
    defaultRetryPolicyId?: string | null;
    metadata?: Record<string, unknown> | null;
  }): Promise<Queue>;

  findById(id: string): Promise<Queue | null>;

  findByName(projectId: string, name: string): Promise<Queue | null>;

  update(
    id: string,
    data: Partial<{
      description: string | null;
      concurrencyLimit: number;
      priority: number;
      maxRetries: number;
      visibilityTimeout: number;
      pollingInterval: number;
      isDefault: boolean;
      state: QueueState;
      defaultRetryPolicyId: string | null;
      metadata: Record<string, unknown> | null;
    }>,
  ): Promise<Queue>;

  delete(id: string): Promise<void>;

  findAll(params: {
    projectId: string;
    page: number;
    limit: number;
    search?: string;
    state?: QueueState;
    sortBy: 'name' | 'priority' | 'createdAt' | 'updatedAt';
    sortOrder: 'asc' | 'desc';
  }): Promise<{ items: Queue[]; total: number }>;

  // Future Worker Compatibility Methods (Stubs / Abstractions)
  claimNextJobs(queueId: string, workerId: string, limit: number): Promise<unknown[]>;
  incrementRunningCount(queueId: string, amount: number): Promise<void>;
  decrementRunningCount(queueId: string, amount: number): Promise<void>;
  updateQueueState(queueId: string, state: QueueState): Promise<Queue>;
}

// ─── Repository Implementation ─────────────────────────────────────────────

export class PrismaQueueRepository implements IQueueRepository {
  public async create(data: {
    projectId: string;
    name: string;
    description?: string | null;
    concurrencyLimit: number;
    priority: number;
    maxRetries: number;
    visibilityTimeout: number;
    pollingInterval: number;
    isDefault: boolean;
    defaultRetryPolicyId?: string | null;
    metadata?: Record<string, unknown> | null;
  }): Promise<Queue> {
    return prisma.queue.create({
      data: {
        projectId: data.projectId,
        name: data.name,
        description: data.description || null,
        concurrencyLimit: data.concurrencyLimit,
        priority: data.priority,
        maxRetries: data.maxRetries,
        visibilityTimeout: data.visibilityTimeout,
        pollingInterval: data.pollingInterval,
        isDefault: data.isDefault,
        defaultRetryPolicyId: data.defaultRetryPolicyId || null,
        metadata: (data.metadata as Prisma.InputJsonValue) ?? Prisma.DbNull,
        state: QueueState.ACTIVE,
      },
    });
  }

  public async findById(id: string): Promise<Queue | null> {
    return prisma.queue.findUnique({
      where: { id },
    });
  }

  public async findByName(projectId: string, name: string): Promise<Queue | null> {
    return prisma.queue.findUnique({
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
      description: string | null;
      concurrencyLimit: number;
      priority: number;
      maxRetries: number;
      visibilityTimeout: number;
      pollingInterval: number;
      isDefault: boolean;
      state: QueueState;
      defaultRetryPolicyId: string | null;
      metadata: Record<string, unknown> | null;
    }>,
  ): Promise<Queue> {
    const updateData: Prisma.QueueUpdateInput = {
      description: data.description,
      concurrencyLimit: data.concurrencyLimit,
      priority: data.priority,
      maxRetries: data.maxRetries,
      visibilityTimeout: data.visibilityTimeout,
      pollingInterval: data.pollingInterval,
      isDefault: data.isDefault,
      state: data.state,
    };

    if (data.defaultRetryPolicyId !== undefined) {
      updateData.defaultRetryPolicy = data.defaultRetryPolicyId
        ? { connect: { id: data.defaultRetryPolicyId } }
        : { disconnect: true };
    }

    if (data.metadata !== undefined) {
      updateData.metadata = (data.metadata as Prisma.InputJsonValue) ?? Prisma.DbNull;
    }

    return prisma.queue.update({
      where: { id },
      data: updateData,
    });
  }

  public async delete(id: string): Promise<void> {
    await prisma.queue.delete({
      where: { id },
    });
  }

  public async findAll(params: {
    projectId: string;
    page: number;
    limit: number;
    search?: string;
    state?: QueueState;
    sortBy: 'name' | 'priority' | 'createdAt' | 'updatedAt';
    sortOrder: 'asc' | 'desc';
  }): Promise<{ items: Queue[]; total: number }> {
    const whereClause: Prisma.QueueWhereInput = {
      projectId: params.projectId,
    };

    if (params.state) {
      whereClause.state = params.state;
    }

    if (params.search) {
      whereClause.OR = [
        { name: { contains: params.search, mode: 'insensitive' } },
        { description: { contains: params.search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.queue.findMany({
        where: whereClause,
        orderBy: {
          [params.sortBy]: params.sortOrder,
        },
        skip: (params.page - 1) * params.limit,
        take: params.limit,
      }),
      prisma.queue.count({
        where: whereClause,
      }),
    ]);

    return {
      items,
      total,
    };
  }

  // ─── Future Worker Compatibility Stubs ─────────────────────────────────────

  public async claimNextJobs(queueId: string, workerId: string, limit: number): Promise<unknown[]> {
    void queueId;
    void workerId;
    void limit;
    // Reserved for Module 6 concurrency management
    return [];
  }

  public async incrementRunningCount(queueId: string, amount: number): Promise<void> {
    void queueId;
    void amount;
    // Reserved for live queue metrics / active concurrency tracking
  }

  public async decrementRunningCount(queueId: string, amount: number): Promise<void> {
    void queueId;
    void amount;
    // Reserved for live queue metrics / active concurrency tracking
  }

  public async updateQueueState(queueId: string, state: QueueState): Promise<Queue> {
    return prisma.queue.update({
      where: { id: queueId },
      data: { state },
    });
  }
}
