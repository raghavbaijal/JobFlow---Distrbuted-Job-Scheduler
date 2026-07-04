import { prisma } from 'database';
import { BackoffType } from '@prisma/client';

export class RetryEngine {
  public async getNextRetryDelay(jobId: string, currentAttempt: number): Promise<{ delay: number; maxAttempts: number } | null> {
    const job = await prisma.job.findUnique({
      where: { id: jobId },
      include: {
        queue: {
          include: {
            defaultRetryPolicy: true,
          },
        },
        retryPolicy: true,
      },
    });

    if (!job) {
      return null;
    }

    const policy = job.retryPolicy || job.queue.defaultRetryPolicy;
    const maxAttempts = policy?.maxAttempts ?? 3;

    if (currentAttempt >= maxAttempts) {
      return null; // Should move to DLQ instead
    }

    const backoffType = policy?.backoffType ?? BackoffType.CONSTANT;
    const backoffDelay = policy?.backoffDelayMs ?? 5000;
    const maxBackoffDelay = policy?.maxBackoffDelayMs ?? 60000;
    const backoffMultiplier = policy?.backoffMultiplier ?? 2.0;

    let delay = backoffDelay;

    if (backoffType === BackoffType.LINEAR) {
      delay = currentAttempt * backoffDelay;
    } else if (backoffType === BackoffType.EXPONENTIAL) {
      delay = backoffDelay * Math.pow(backoffMultiplier, currentAttempt - 1);
    }

    delay = Math.min(delay, maxBackoffDelay);

    return { delay, maxAttempts };
  }
}
