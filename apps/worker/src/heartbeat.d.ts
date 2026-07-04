export declare class HeartbeatService {
    private heartbeatInterval;
    private lastCpuTimes;
    start(workerId: string, intervalMs: number, getActiveJobsCount: () => number, onStaleOrPaused?: () => void): void;
    stop(): void;
    private getSystemCpuTimes;
    private calculateCpuUsage;
}
//# sourceMappingURL=heartbeat.d.ts.map