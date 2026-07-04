import { prisma } from 'database';
import { QueueMetricsDTO } from 'contracts';

export interface IQueueMetricsRepository {
  getMetrics(queueId: string): Promise<QueueMetricsDTO | null>;
}

export class PrismaQueueMetricsRepository implements IQueueMetricsRepository {
  public async getMetrics(queueId: string): Promise<QueueMetricsDTO | null> {
    // 1. Fetch queue to verify existence and get its projectId
    const queue = await prisma.queue.findUnique({
      where: { id: queueId },
      select: { id: true, projectId: true },
    });

    if (!queue) {
      return null;
    }

    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

    // 2. Perform concurrent aggregation counts for Job states on this queue
    const [
      queuedCount,
      scheduledCount,
      runningCount,
      completedCount,
      failedCount,
      retryPendingCount,
      deadLetterCount,
      workerCount,
      recentExecutions,
      throughputCount,
    ] = await Promise.all([
      // queuedJobs: QUEUED status
      prisma.job.count({ where: { queueId, status: 'QUEUED' } }),
      // scheduledJobs: SCHEDULED or CREATED
      prisma.job.count({ where: { queueId, status: { in: ['SCHEDULED', 'CREATED'] } } }),
      // runningJobs: RUNNING or CLAIMED
      prisma.job.count({ where: { queueId, status: { in: ['RUNNING', 'CLAIMED'] } } }),
      // completedJobs: COMPLETED
      prisma.job.count({ where: { queueId, status: 'COMPLETED' } }),
      // failedJobs: FAILED
      prisma.job.count({ where: { queueId, status: 'FAILED' } }),
      // retriedJobs: RETRY_PENDING
      prisma.job.count({ where: { queueId, status: 'RETRY_PENDING' } }),
      // deadLetterJobs: DeadLetterQueue records matching this queue
      prisma.deadLetterQueue.count({
        where: {
          job: { queueId },
        },
      }),
      // workerCount: Active workers attached to this project
      prisma.worker.count({
        where: {
          projectId: queue.projectId,
          status: 'ACTIVE',
        },
      }),
      // For average execution time and last processed time: last 100 completed executions
      prisma.jobExecution.findMany({
        where: {
          job: { queueId },
          status: 'COMPLETED',
          finishedAt: { not: null },
        },
        orderBy: { finishedAt: 'desc' },
        take: 100,
        select: {
          startedAt: true,
          finishedAt: true,
        },
      }),
      // Throughput count: completed jobs in the last 1 hour
      prisma.job.count({
        where: {
          queueId,
          status: 'COMPLETED',
          updatedAt: { gte: oneHourAgo },
        },
      }),
    ]);

    // Calculate average execution time
    let averageExecutionTime = 0;
    if (recentExecutions.length > 0) {
      const totalDuration = recentExecutions.reduce((sum, exec) => {
        const start = exec.startedAt.getTime();
        const end = exec.finishedAt ? exec.finishedAt.getTime() : start;
        return sum + (end - start);
      }, 0);
      averageExecutionTime = Math.round(totalDuration / recentExecutions.length);
    }

    // Calculate throughput (processed per second over the last hour)
    // Throughput = completed jobs in last hour / 3600 seconds
    const throughput = parseFloat((throughputCount / 3600).toFixed(4));

    // Get last processed at timestamp
    const lastProcessedAt = recentExecutions.length > 0 && recentExecutions[0].finishedAt
      ? recentExecutions[0].finishedAt
      : null;

    return {
      queueId,
      queuedJobs: queuedCount,
      scheduledJobs: scheduledCount,
      runningJobs: runningCount,
      completedJobs: completedCount,
      failedJobs: failedCount,
      retriedJobs: retryPendingCount,
      deadLetterJobs: deadLetterCount,
      workerCount,
      averageExecutionTime,
      throughput,
      lastProcessedAt,
    };
  }
}
