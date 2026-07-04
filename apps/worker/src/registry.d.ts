import { WorkerStatus } from '@prisma/client';
export declare class WorkerRegistry {
    register(projectId: string, name: string, ipAddress: string): Promise<string>;
    deregister(workerId: string): Promise<void>;
    updateStatus(workerId: string, status: WorkerStatus): Promise<void>;
}
//# sourceMappingURL=registry.d.ts.map