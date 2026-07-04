import { Job, JobStatus, Prisma, JobExecution } from '@prisma/client';
import { prisma } from 'database';

export interface IJobRepository {
  create(data: {
    projectId: string;
    queueId: string;
    batchId?: string | null;
    retryPolicyId?: string | null;
    cronScheduleId?: string | null;
    name: string;
    description?: string | null;
    idempotencyKey?: string | null;
    priority: number;
    payload: Record<string, unknown> | unknown;
    delay: number;
    status: JobStatus;
    runAt: Date;
    metadata?: Record<string, unknown> | null;
    tags?: string[];
  }): Promise<Job>;

  findById(id: string): Promise<(Job & { executions: JobExecution[] }) | null>;

  findByIdempotencyKey(projectId: string, idempotencyKey: string): Promise<Job | null>;

  update(
    id: string,
    data: Partial<{
      priority: number;
      status: JobStatus;
      runAt: Date;
      leaseExpiresAt: Date | null;
      lastWorkerId: string | null;
      metadata: Record<string, unknown> | null;
      tags: string[];
    }>,
  ): Promise<Job>;

  delete(id: string): Promise<void>;

  findAll(params: {
    queueId: string;
    page: number;
    limit: number;
    search?: string;
    status?: JobStatus;
    batchId?: string;
    tags?: string[];
    sortBy: 'name' | 'priority' | 'runAt' | 'createdAt' | 'updatedAt';
    sortOrder: 'asc' | 'desc';
  }): Promise<{ items: Job[]; total: number }>;

  createBatch(
    batchName: string | null,
    projectId: string,
    queueId: string,
    jobs: Array<{
      name: string;
      description?: string | null;
      priority: number;
      payload: Record<string, unknown> | unknown;
      delay: number;
      idempotencyKey?: string | null;
      tags?: string[];
      retryPolicyId?: string | null;
      metadata?: Record<string, unknown> | null;
    }>,
  ): Promise<{ batchId: string; createdJobs: Job[] }>;

  claimJobs(
    queueId: string,
    workerId: string,
    limit: number,
    visibilityTimeoutSec: number,
  ): Promise<Job[]>;
}

export class PrismaJobRepository implements IJobRepository {
  public async create(data: {
    projectId: string;
    queueId: string;
    batchId?: string | null;
    retryPolicyId?: string | null;
    cronScheduleId?: string | null;
    name: string;
    description?: string | null;
    idempotencyKey?: string | null;
    priority: number;
    payload: Record<string, unknown> | unknown;
    delay: number;
    status: JobStatus;
    runAt: Date;
    metadata?: Record<string, unknown> | null;
    tags?: string[];
  }): Promise<Job> {
    return prisma.job.create({
      data: {
        projectId: data.projectId,
        queueId: data.queueId,
        batchId: data.batchId || null,
        retryPolicyId: data.retryPolicyId || null,
        cronScheduleId: data.cronScheduleId || null,
        name: data.name,
        description: data.description || null,
        idempotencyKey: data.idempotencyKey || null,
        priority: data.priority,
        payload: (data.payload as Prisma.InputJsonValue) ?? Prisma.DbNull,
        delay: data.delay,
        status: data.status,
        runAt: data.runAt,
        metadata: (data.metadata as Prisma.InputJsonValue) ?? Prisma.DbNull,
        tags: data.tags || [],
      },
    });
  }

  public async findById(id: string): Promise<(Job & { executions: JobExecution[] }) | null> {
    return prisma.job.findUnique({
      where: { id },
      include: {
        executions: {
          orderBy: { attempt: 'desc' },
        },
      },
    });
  }

  public async findByIdempotencyKey(projectId: string, idempotencyKey: string): Promise<Job | null> {
    return prisma.job.findUnique({
      where: {
        projectId_idempotencyKey: {
          projectId,
          idempotencyKey,
        },
      },
    });
  }

  public async update(
    id: string,
    data: Partial<{
      priority: number;
      status: JobStatus;
      runAt: Date;
      leaseExpiresAt: Date | null;
      lastWorkerId: string | null;
      metadata: Record<string, unknown> | null;
      tags: string[];
    }>,
  ): Promise<Job> {
    const updateData: Prisma.JobUpdateInput = {
      priority: data.priority,
      status: data.status,
      runAt: data.runAt,
      leaseExpiresAt: data.leaseExpiresAt,
      lastWorkerId: data.lastWorkerId,
      tags: data.tags,
    };

    if (data.metadata !== undefined) {
      updateData.metadata = (data.metadata as Prisma.InputJsonValue) ?? Prisma.DbNull;
    }

    return prisma.job.update({
      where: { id },
      data: updateData,
    });
  }

  public async delete(id: string): Promise<void> {
    await prisma.job.delete({
      where: { id },
    });
  }

  public async findAll(params: {
    queueId: string;
    page: number;
    limit: number;
    search?: string;
    status?: JobStatus;
    batchId?: string;
    tags?: string[];
    sortBy: 'name' | 'priority' | 'runAt' | 'createdAt' | 'updatedAt';
    sortOrder: 'asc' | 'desc';
  }): Promise<{ items: Job[]; total: number }> {
    const whereClause: Prisma.JobWhereInput = {
      queueId: params.queueId,
    };

    if (params.status) {
      whereClause.status = params.status;
    }

    if (params.batchId) {
      whereClause.batchId = params.batchId;
    }

    if (params.tags && params.tags.length > 0) {
      whereClause.tags = { hasEvery: params.tags };
    }

    if (params.search) {
      whereClause.OR = [
        { name: { contains: params.search, mode: 'insensitive' } },
        { description: { contains: params.search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.job.findMany({
        where: whereClause,
        orderBy: {
          [params.sortBy]: params.sortOrder,
        },
        skip: (params.page - 1) * params.limit,
        take: params.limit,
      }),
      prisma.job.count({
        where: whereClause,
      }),
    ]);

    return {
      items,
      total,
    };
  }

  public async createBatch(
    batchName: string | null,
    projectId: string,
    queueId: string,
    jobs: Array<{
      name: string;
      description?: string | null;
      priority: number;
      payload: Record<string, unknown> | unknown;
      delay: number;
      idempotencyKey?: string | null;
      tags?: string[];
      retryPolicyId?: string | null;
      metadata?: Record<string, unknown> | null;
    }>,
  ): Promise<{ batchId: string; createdJobs: Job[] }> {
    // Wrap batch creation and job insertions in a transaction
    return prisma.$transaction(async (tx) => {
      const batch = await tx.batch.create({
        data: {
          projectId,
          name: batchName,
        },
      });

      const createdJobs: Job[] = [];

      for (const jobData of jobs) {
        // Enforce idempotency if key provided
        if (jobData.idempotencyKey) {
          const existing = await tx.job.findUnique({
            where: {
              projectId_idempotencyKey: {
                projectId,
                idempotencyKey: jobData.idempotencyKey,
              },
            },
          });
          if (existing) {
            createdJobs.push(existing);
            continue;
          }
        }

        const runAt = new Date(Date.now() + jobData.delay);

        const newJob = await tx.job.create({
          data: {
            projectId,
            queueId,
            batchId: batch.id,
            retryPolicyId: jobData.retryPolicyId || null,
            name: jobData.name,
            description: jobData.description || null,
            idempotencyKey: jobData.idempotencyKey || null,
            priority: jobData.priority,
            payload: (jobData.payload as Prisma.InputJsonValue) ?? Prisma.DbNull,
            delay: jobData.delay,
            status: JobStatus.QUEUED,
            runAt,
            metadata: (jobData.metadata as Prisma.InputJsonValue) ?? Prisma.DbNull,
            tags: jobData.tags || [],
          },
        });
        createdJobs.push(newJob);
      }

      return {
        batchId: batch.id,
        createdJobs,
      };
    });
  }

  public async claimJobs(
    queueId: string,
    workerId: string,
    limit: number,
    visibilityTimeoutSec: number,
  ): Promise<Job[]> {
    return prisma.$transaction(async (tx) => {
      // Find candidate jobs using raw SQL to apply SKIP LOCKED
      const jobs = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM "Job"
        WHERE "queueId" = ${queueId}::uuid
          AND "status" IN ('QUEUED', 'RETRY_PENDING')
          AND "runAt" <= NOW()
        ORDER BY "priority" DESC, "runAt" ASC
        LIMIT ${limit}
        FOR UPDATE SKIP LOCKED
      `;

      if (jobs.length === 0) {
        return [];
      }

      const jobIds = jobs.map((j) => j.id);
      const leaseExpiresAt = new Date(Date.now() + visibilityTimeoutSec * 1000);

      // Update status and lease details
      await tx.job.updateMany({
        where: { id: { in: jobIds } },
        data: {
          status: JobStatus.RUNNING,
          lastWorkerId: workerId,
          leaseExpiresAt,
          version: { increment: 1 },
        },
      });

      // Retrieve full details
      return tx.job.findMany({
        where: { id: { in: jobIds } },
        orderBy: [{ priority: 'desc' }, { runAt: 'asc' }],
      });
    });
  }
}
