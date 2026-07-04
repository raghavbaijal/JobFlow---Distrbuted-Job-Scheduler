import { prisma } from 'database';
import { JobStatus } from '@prisma/client';
import { WorkerRegistry } from './registry.js';
import { JobClaimer } from './claim.js';
import { ExecutionService } from './execution.js';
import { LeaseService } from './lease.js';
import { HeartbeatService } from './heartbeat.js';
import { ShutdownService } from './shutdown.js';

export interface WorkerRuntimeOptions {
  projectId: string;
  queueId: string;
  concurrency?: number;
  pollingIntervalMs?: number;
  batchSize?: number;
  visibilityTimeoutSec?: number;
  heartbeatIntervalMs?: number;
  gracefulTimeoutMs?: number;
  workerName?: string;
  ipAddress?: string;
}

export class WorkerRuntime {
  private workerId: string | null = null;
  private runningJobs = new Map<string, Promise<void>>();
  private pollerTimeout: NodeJS.Timeout | null = null;
  private isPaused = false;
  private isStopped = false;

  private concurrency: number;
  private pollingIntervalMs: number;
  private batchSize: number;
  private visibilityTimeoutSec: number;
  private heartbeatIntervalMs: number;
  private gracefulTimeoutMs: number;
  private workerName: string;
  private ipAddress: string;

  constructor(
    private readonly options: WorkerRuntimeOptions,
    private readonly registry: WorkerRegistry,
    private readonly claimer: JobClaimer,
    private readonly executionService: ExecutionService,
    private readonly leaseService: LeaseService,
    private readonly heartbeatService: HeartbeatService,
    private readonly shutdownService: ShutdownService,
  ) {
    this.concurrency = options.concurrency ?? 5;
    this.pollingIntervalMs = options.pollingIntervalMs ?? 1000;
    this.batchSize = options.batchSize ?? 5;
    this.visibilityTimeoutSec = options.visibilityTimeoutSec ?? 30;
    this.heartbeatIntervalMs = options.heartbeatIntervalMs ?? 5000;
    this.gracefulTimeoutMs = options.gracefulTimeoutMs ?? 10000;
    this.workerName = options.workerName ?? `worker-${Math.random().toString(36).substring(2, 8)}`;
    this.ipAddress = options.ipAddress ?? '127.0.0.1';
  }

  public async start(): Promise<void> {
    // 1. Register worker
    this.workerId = await this.registry.register(
      this.options.projectId,
      this.workerName,
      this.ipAddress,
    );

    // 2. Start heartbeat service
    this.heartbeatService.start(
      this.workerId,
      this.heartbeatIntervalMs,
      () => this.runningJobs.size,
      async () => {
        // Callback if worker becomes stale or paused externally
        this.pause();
      },
    );

    // 3. Start lease service
    this.leaseService.start(this.workerId, this.visibilityTimeoutSec);

    // 4. Register shutdown listeners
    this.shutdownService.register(
      (timeout) => this.shutdown(timeout),
      this.gracefulTimeoutMs,
    );

    // 5. Start polling loop
    this.poll();
  }

  public pause(): void {
    this.isPaused = true;
    if (this.pollerTimeout) {
      clearTimeout(this.pollerTimeout);
      this.pollerTimeout = null;
    }
  }

  public resume(): void {
    this.isPaused = false;
    this.poll();
  }

  public getWorkerId(): string | null {
    return this.workerId;
  }

  public getActiveJobsCount(): number {
    return this.runningJobs.size;
  }

  private poll = async (): Promise<void> => {
    if (this.isPaused || this.isStopped || !this.workerId) {
      return;
    }

    // Enforce backpressure/concurrency limit check
    if (this.runningJobs.size >= this.concurrency) {
      // Re-schedule poll when slots become free, don't query DB now
      return;
    }

    const availableSlots = this.concurrency - this.runningJobs.size;
    const limit = Math.min(this.batchSize, availableSlots);

    const claimedJobs = await this.claimer.claim(
      this.options.queueId,
      this.workerId,
      limit,
      this.visibilityTimeoutSec,
    );

    for (const job of claimedJobs) {
      this.leaseService.registerJob(job.id);

      const executionPromise = this.executionService
        .execute(job, this.workerId)
        .catch(() => {
          // Errors are handled inside executionService (retry/DLQ)
        })
        .finally(() => {
          this.runningJobs.delete(job.id);
          this.leaseService.deregisterJob(job.id);
          // Trigger immediate poll check to fill slots
          this.poll();
        });

      this.runningJobs.set(job.id, executionPromise);
    }

    // Schedule next poll interval
    if (this.runningJobs.size < this.concurrency) {
      this.pollerTimeout = setTimeout(() => this.poll(), this.pollingIntervalMs);
    }
  };

  public async shutdown(timeoutMs: number): Promise<void> {
    this.isStopped = true;
    this.pause();

    // Stop helper services
    this.heartbeatService.stop();
    this.leaseService.stop();

    if (this.workerId) {
      await this.registry.deregister(this.workerId);
    }

    // Wait for running jobs to finish
    if (this.runningJobs.size > 0) {
      const waitStart = Date.now();
      while (this.runningJobs.size > 0 && Date.now() - waitStart < timeoutMs) {
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
    }

    // Release any leases that are still running after the timeout
    if (this.runningJobs.size > 0 && this.workerId) {
      const unfinishedJobIds = Array.from(this.runningJobs.keys());
      try {
        await prisma.job.updateMany({
          where: {
            id: { in: unfinishedJobIds },
            lastWorkerId: this.workerId,
            status: JobStatus.RUNNING,
          },
          data: {
            status: JobStatus.QUEUED,
            leaseExpiresAt: null,
            lastWorkerId: null,
          },
        });
      } catch (err) {
        // Ignore errors during emergency release
      }
    }

    this.runningJobs.clear();
  }
}
