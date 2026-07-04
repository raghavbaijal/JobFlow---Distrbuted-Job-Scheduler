export declare class RetryEngine {
    getNextRetryDelay(jobId: string, currentAttempt: number): Promise<{
        delay: number;
        maxAttempts: number;
    } | null>;
}
//# sourceMappingURL=retry.d.ts.map