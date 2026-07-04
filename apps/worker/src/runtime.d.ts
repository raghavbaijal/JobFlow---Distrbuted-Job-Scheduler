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
export declare class WorkerRuntime {
    private readonly options;
    private readonly registry;
    private readonly claimer;
    private readonly executionService;
    private readonly leaseService;
    private readonly heartbeatService;
    private readonly shutdownService;
    private workerId;
    private runningJobs;
    private pollerTimeout;
    private isPaused;
    private isStopped;
    private concurrency;
    private pollingIntervalMs;
    private batchSize;
    private visibilityTimeoutSec;
    private heartbeatIntervalMs;
    private gracefulTimeoutMs;
    private workerName;
    private ipAddress;
    constructor(options: WorkerRuntimeOptions, registry: WorkerRegistry, claimer: JobClaimer, executionService: ExecutionService, leaseService: LeaseService, heartbeatService: HeartbeatService, shutdownService: ShutdownService);
    start(): Promise<void>;
    pause(): void;
    resume(): void;
    getWorkerId(): string | null;
    getActiveJobsCount(): number;
    private poll;
    shutdown(timeoutMs: number): Promise<void>;
}
//# sourceMappingURL=runtime.d.ts.map