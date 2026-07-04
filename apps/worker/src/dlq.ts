import { prisma } from 'database';

export class DeadLetterService {
  public async moveToDeadLetter(
    jobId: string,
    error: Error,
    attemptCount: number,
    workerId: string,
  ): Promise<void> {
    const now = new Date();

    const richReason = JSON.stringify({
      message: error.message,
      stack: error.stack || 'No stack trace available',
      attemptCount,
      workerId,
      timestamp: now.toISOString(),
    });

    await prisma.$transaction([
      prisma.deadLetterQueue.create({
        data: {
          jobId,
          reason: richReason,
          movedAt: now,
        },
      }),
      prisma.job.update({
        where: { id: jobId },
        data: {
          status: 'DEAD_LETTER',
          leaseExpiresAt: null,
          lastWorkerId: workerId,
        },
      }),
    ]);
  }
}
