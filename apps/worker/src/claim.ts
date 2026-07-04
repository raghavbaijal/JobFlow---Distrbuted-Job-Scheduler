import { prisma } from 'database';
import { Job, JobStatus } from '@prisma/client';

export class JobClaimer {
  public async claim(
    queueId: string,
    workerId: string,
    limit: number,
    visibilityTimeoutSec: number,
  ): Promise<Job[]> {
    try {
      return await prisma.$transaction(async (tx) => {
        // Find matching jobs using FOR UPDATE SKIP LOCKED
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

        // Claim locked jobs
        await tx.job.updateMany({
          where: { id: { in: jobIds } },
          data: {
            status: JobStatus.RUNNING,
            lastWorkerId: workerId,
            leaseExpiresAt,
            version: { increment: 1 },
          },
        });

        // Retrieve claimed details
        return tx.job.findMany({
          where: { id: { in: jobIds } },
          orderBy: [{ priority: 'desc' }, { runAt: 'asc' }],
        });
      });
    } catch (err) {
      // In case of deadlock or network issues, return empty array
      return [];
    }
  }
}
