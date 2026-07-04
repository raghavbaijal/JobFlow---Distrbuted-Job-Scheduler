export declare class LeaseService {
    private leaseRenewInterval;
    private activeJobs;
    start(workerId: string, visibilityTimeoutSec: number): void;
    registerJob(jobId: string): void;
    deregisterJob(jobId: string): void;
    getActiveJobs(): string[];
    stop(): void;
}
//# sourceMappingURL=lease.d.ts.map