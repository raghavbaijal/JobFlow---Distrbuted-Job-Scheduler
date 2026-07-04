import { prisma } from 'database';
import { JobStatus, WorkerStatus, BackoffType } from '@prisma/client';

export class RecoveryUseCase {
  /**
   * Executes the recovery run:
   * 1. Detects stale workers (no heartbeat for 30s) and marks them INACTIVE.
   * 2. Finds jobs in RUNNING status whose lease has expired.
   * 3. Reclaims those jobs (reschedules them with backoff or moves to DLQ).
   */
  public async execute(staleThresholdMs = 30000): Promise<{ reclaimedJobCount: number; markedStaleWorkerCount: number }> {
    const now = new Date();
    const staleTime = new Date(now.getTime() - staleThresholdMs);

    // ── 1. Mark Stale Workers INACTIVE ────────────────────────────────────────
    const staleWorkers = await prisma.worker.findMany({
      where: {
        status: WorkerStatus.ACTIVE,
        lastHeartbeatAt: { lt: staleTime },
      },
      select: { id: true },
    });

    const staleWorkerIds = staleWorkers.map((w) => w.id);

    if (staleWorkerIds.length > 0) {
      await prisma.worker.updateMany({
        where: { id: { in: staleWorkerIds } },
        data: { status: WorkerStatus.INACTIVE },
      });
    }

    // ── 2. Find Expired Leases ────────────────────────────────────────────────
    // Jobs are expired if their leaseExpiresAt < now OR their assigned worker is INACTIVE/stale
    const expiredJobs = await prisma.job.findMany({
      where: {
        status: JobStatus.RUNNING,
        OR: [
          { leaseExpiresAt: { lt: now } },
          { lastWorkerId: { in: staleWorkerIds } },
        ],
      },
      include: {
        queue: {
          include: {
            defaultRetryPolicy: true,
          },
        },
        retryPolicy: true,
        executions: {
          orderBy: { attempt: 'desc' },
          take: 1,
        },
      },
    });

    let reclaimedJobCount = 0;

    for (const job of expiredJobs) {
      await prisma.$transaction(async (tx) => {
        // Double check status inside transaction
        const freshJob = await tx.job.findUnique({
          where: { id: job.id },
          select: { status: true, version: true },
        });

        if (!freshJob || freshJob.status !== JobStatus.RUNNING) {
          return; // Already resolved/claimed
        }

        // Determine retry policy
        const policy = job.retryPolicy || job.queue.defaultRetryPolicy;
        const maxAttempts = policy?.maxAttempts ?? 3;
        const backoffType = policy?.backoffType ?? BackoffType.CONSTANT;
        const backoffDelay = policy?.backoffDelayMs ?? 5000;
        const maxBackoffDelay = policy?.maxBackoffDelayMs ?? 60000;
        const backoffMultiplier = policy?.backoffMultiplier ?? 2.0;

        // Count previous attempts
        const latestExecution = job.executions[0];
        const currentAttempt = latestExecution ? latestExecution.attempt : 1;

        // Complete the current execution as FAILED
        if (latestExecution && !latestExecution.finishedAt) {
          const executionId = latestExecution.id;
          await tx.jobExecution.update({
            where: { id: executionId },
            data: {
              status: JobStatus.FAILED,
              finishedAt: now,
              error: 'Lease expired or worker went stale',
            },
          });

          await tx.jobLog.create({
            data: {
              jobExecutionId: executionId,
              level: 'error',
              message: 'Job execution interrupted: lease expired or worker went stale.',
              timestamp: now,
            },
          });
        }

        if (currentAttempt < maxAttempts) {
          // Calculate backoff
          let delay = backoffDelay;
          if (backoffType === BackoffType.LINEAR) {
            delay = currentAttempt * backoffDelay;
          } else if (backoffType === BackoffType.EXPONENTIAL) {
            delay = backoffDelay * Math.pow(backoffMultiplier, currentAttempt - 1);
          }
          delay = Math.min(delay, maxBackoffDelay);

          const nextRunAt = new Date(now.getTime() + delay);

          // Update job back to RETRY_PENDING / QUEUED
          await tx.job.update({
            where: { id: job.id },
            data: {
              status: JobStatus.RETRY_PENDING,
              runAt: nextRunAt,
              leaseExpiresAt: null,
              lastWorkerId: null,
              version: { increment: 1 },
            },
          });
        } else {
          // Move to DLQ
          await tx.job.update({
            where: { id: job.id },
            data: {
              status: JobStatus.DEAD_LETTER,
              leaseExpiresAt: null,
              lastWorkerId: null,
              version: { increment: 1 },
            },
          });

          await tx.deadLetterQueue.create({
            data: {
              jobId: job.id,
              reason: `Lease expired or worker went stale. Maximum retry attempts (${maxAttempts}) reached.`,
              movedAt: now,
            },
          });
        }

        reclaimedJobCount++;
      });
    }

    return {
      reclaimedJobCount,
      markedStaleWorkerCount: staleWorkerIds.length,
    };
  }
}
