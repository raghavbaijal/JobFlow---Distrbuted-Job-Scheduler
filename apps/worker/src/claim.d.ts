import { Job } from '@prisma/client';
export declare class JobClaimer {
    claim(queueId: string, workerId: string, limit: number, visibilityTimeoutSec: number): Promise<Job[]>;
}
//# sourceMappingURL=claim.d.ts.map