import { prisma } from 'database';

export class LeaseService {
  private leaseRenewInterval: NodeJS.Timeout | null = null;
  private activeJobs = new Set<string>();

  public start(workerId: string, visibilityTimeoutSec: number): void {
    if (this.leaseRenewInterval) {
      clearInterval(this.leaseRenewInterval);
    }

    // Renew leases at half of visibility timeout
    const intervalMs = Math.max(1000, (visibilityTimeoutSec * 1000) / 2);

    this.leaseRenewInterval = setInterval(async () => {
      if (this.activeJobs.size === 0) {
        return;
      }

      const jobIds = Array.from(this.activeJobs);
      const nextLeaseExpiresAt = new Date(Date.now() + visibilityTimeoutSec * 1000);

      try {
        await prisma.job.updateMany({
          where: {
            id: { in: jobIds },
            lastWorkerId: workerId,
            status: 'RUNNING',
          },
          data: {
            leaseExpiresAt: nextLeaseExpiresAt,
          },
        });
      } catch (err) {
        // Keep attempting lease renewal in next interval
      }
    }, intervalMs);
  }

  public registerJob(jobId: string): void {
    this.activeJobs.add(jobId);
  }

  public deregisterJob(jobId: string): void {
    this.activeJobs.delete(jobId);
  }

  public getActiveJobs(): string[] {
    return Array.from(this.activeJobs);
  }

  public stop(): void {
    if (this.leaseRenewInterval) {
      clearInterval(this.leaseRenewInterval);
      this.leaseRenewInterval = null;
    }
    this.activeJobs.clear();
  }
}
