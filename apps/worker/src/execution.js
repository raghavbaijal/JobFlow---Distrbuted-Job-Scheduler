"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExecutionService = void 0;
const database_1 = require("database");
class ExecutionService {
    retryEngine;
    dlqService;
    handlers = new Map();
    constructor(retryEngine, dlqService) {
        this.retryEngine = retryEngine;
        this.dlqService = dlqService;
        // Register default test handlers
        this.registerHandler('success', async () => ({ status: 'success' }));
        this.registerHandler('fail', async () => {
            throw new Error('Simulated task execution failure');
        });
        this.registerHandler('delay', async (payload) => {
            const ms = payload?.ms ?? 1000;
            await new Promise((resolve) => setTimeout(resolve, ms));
            return { status: 'success', slept: ms };
        });
    }
    registerHandler(name, handler) {
        this.handlers.set(name, handler);
    }
    async execute(job, workerId) {
        const now = new Date();
        // 1. Determine execution attempt count
        const previousAttempts = await database_1.prisma.jobExecution.count({
            where: { jobId: job.id },
        });
        const currentAttempt = previousAttempts + 1;
        // 2. Create JobExecution in DB
        const execution = await database_1.prisma.jobExecution.create({
            data: {
                jobId: job.id,
                workerId,
                attempt: currentAttempt,
                status: 'RUNNING',
                startedAt: now,
            },
        });
        // 3. Log initial entry
        await database_1.prisma.jobLog.create({
            data: {
                jobExecutionId: execution.id,
                level: 'info',
                message: `Worker claimed job attempt #${currentAttempt}`,
                timestamp: now,
            },
        });
        try {
            // 4. Resolve Handler
            const handler = this.handlers.get(job.name) || this.handlers.get('success');
            if (!handler) {
                throw new Error(`No executor handler registered for task: ${job.name}`);
            }
            // Execute Handler
            const result = await handler(job.payload);
            // 5. Success Pipeline
            const finishTime = new Date();
            await database_1.prisma.jobExecution.update({
                where: { id: execution.id },
                data: {
                    status: 'COMPLETED',
                    finishedAt: finishTime,
                },
            });
            await database_1.prisma.jobLog.create({
                data: {
                    jobExecutionId: execution.id,
                    level: 'info',
                    message: `Job completed successfully: ${JSON.stringify(result)}`,
                    timestamp: finishTime,
                },
            });
            await database_1.prisma.job.update({
                where: { id: job.id },
                data: {
                    status: 'COMPLETED',
                    leaseExpiresAt: null,
                    lastWorkerId: workerId,
                    version: { increment: 1 },
                },
            });
        }
        catch (err) {
            const finishTime = new Date();
            const errorMessage = err.message || String(err);
            // Log failure execution details
            await database_1.prisma.jobExecution.update({
                where: { id: execution.id },
                data: {
                    status: 'FAILED',
                    finishedAt: finishTime,
                    error: errorMessage,
                },
            });
            await database_1.prisma.jobLog.create({
                data: {
                    jobExecutionId: execution.id,
                    level: 'error',
                    message: `Job failed with error: ${errorMessage}\nStack: ${err.stack || ''}`,
                    timestamp: finishTime,
                },
            });
            // 6. Retry / DLQ Pipeline
            const retryDetails = await this.retryEngine.getNextRetryDelay(job.id, currentAttempt);
            if (retryDetails) {
                // Schedule next retry
                const nextRunAt = new Date(Date.now() + retryDetails.delay);
                await database_1.prisma.job.update({
                    where: { id: job.id },
                    data: {
                        status: 'RETRY_PENDING',
                        runAt: nextRunAt,
                        leaseExpiresAt: null,
                        lastWorkerId: workerId,
                        version: { increment: 1 },
                    },
                });
            }
            else {
                // Move to DLQ
                await this.dlqService.moveToDeadLetter(job.id, err, currentAttempt, workerId);
            }
        }
    }
}
exports.ExecutionService = ExecutionService;
//# sourceMappingURL=execution.js.map