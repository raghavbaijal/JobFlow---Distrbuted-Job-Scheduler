import { Job } from '@prisma/client';
import { RetryEngine } from './retry.js';
import { DeadLetterService } from './dlq.js';
export type JobHandler = (payload: any) => Promise<any>;
export declare class ExecutionService {
    private readonly retryEngine;
    private readonly dlqService;
    private handlers;
    constructor(retryEngine: RetryEngine, dlqService: DeadLetterService);
    registerHandler(name: string, handler: JobHandler): void;
    execute(job: Job, workerId: string): Promise<void>;
}
//# sourceMappingURL=execution.d.ts.map