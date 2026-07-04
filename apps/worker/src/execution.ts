import { prisma } from 'database';
import { Job } from '@prisma/client';
import { RetryEngine } from './retry.js';
import { DeadLetterService } from './dlq.js';

// Job payloads are dynamic JSON from the queue — any is intentional here.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type JobHandler = (payload: any) => Promise<any>;

export class ExecutionService {
  private handlers = new Map<string, JobHandler>();

  constructor(
    private readonly retryEngine: RetryEngine,
    private readonly dlqService: DeadLetterService,
  ) {
    // Register default test handlers
    this.registerHandler('success', async () => ({ status: 'success' }));
    this.registerHandler('fail', async () => {
      throw new Error('Simulated task execution failure');
    });
    this.registerHandler('delay', async (payload: { ms?: number }) => {
      const ms = payload?.ms ?? 1000;
      await new Promise((resolve) => setTimeout(resolve, ms));
      return { status: 'success', slept: ms };
    });
  }

  public registerHandler(name: string, handler: JobHandler): void {
    this.handlers.set(name, handler);
  }

  public async execute(job: Job, workerId: string): Promise<void> {
    const now = new Date();

    // 1. Determine execution attempt count
    const previousAttempts = await prisma.jobExecution.count({
      where: { jobId: job.id },
    });
    const currentAttempt = previousAttempts + 1;

    // 2. Create JobExecution in DB
    const execution = await prisma.jobExecution.create({
      data: {
        jobId: job.id,
        workerId,
        attempt: currentAttempt,
        status: 'RUNNING',
        startedAt: now,
      },
    });

    // 3. Log initial entry
    await prisma.jobLog.create({
      data: {
        jobExecutionId: execution.id,
        level: 'info',
        message: `Worker claimed job attempt #${currentAttempt}`,
        timestamp: now,
      },
    });

    try {
      // 4. Resolve Handler
      const handler = this.handlers.get(job.name) || this.handlers.get('success');
      if (!handler) {
        throw new Error(`No executor handler registered for task: ${job.name}`);
      }

      // Execute Handler
      const result = await handler(job.payload);

      // 5. Success Pipeline
      const finishTime = new Date();
      await prisma.jobExecution.update({
        where: { id: execution.id },
        data: {
          status: 'COMPLETED',
          finishedAt: finishTime,
        },
      });

      await prisma.jobLog.create({
        data: {
          jobExecutionId: execution.id,
          level: 'info',
          message: `Job completed successfully: ${JSON.stringify(result)}`,
          timestamp: finishTime,
        },
      });

      await prisma.job.update({
        where: { id: job.id },
        data: {
          status: 'COMPLETED',
          leaseExpiresAt: null,
          lastWorkerId: workerId,
          version: { increment: 1 },
        },
      });
    } catch (err: unknown) {
      const finishTime = new Date();
      const errorObj = err instanceof Error ? err : new Error(String(err));
      const errorMessage = errorObj.message;

      // Log failure execution details
      await prisma.jobExecution.update({
        where: { id: execution.id },
        data: {
          status: 'FAILED',
          finishedAt: finishTime,
          error: errorMessage,
        },
      });

      await prisma.jobLog.create({
        data: {
          jobExecutionId: execution.id,
          level: 'error',
          message: `Job failed with error: ${errorMessage}\nStack: ${errorObj.stack || ''}`,
          timestamp: finishTime,
        },
      });

      // 6. Retry / DLQ Pipeline
      const retryDetails = await this.retryEngine.getNextRetryDelay(job.id, currentAttempt);

      if (retryDetails) {
        // Schedule next retry
        const nextRunAt = new Date(Date.now() + retryDetails.delay);
        await prisma.job.update({
          where: { id: job.id },
          data: {
            status: 'RETRY_PENDING',
            runAt: nextRunAt,
            leaseExpiresAt: null,
            lastWorkerId: workerId,
            version: { increment: 1 },
          },
        });
      } else {
        // Move to DLQ
        await this.dlqService.moveToDeadLetter(job.id, errorObj, currentAttempt, workerId);
      }
    }
  }
}
