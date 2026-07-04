"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RetryEngine = void 0;
const database_1 = require("database");
const client_1 = require("@prisma/client");
class RetryEngine {
    async getNextRetryDelay(jobId, currentAttempt) {
        const job = await database_1.prisma.job.findUnique({
            where: { id: jobId },
            include: {
                queue: {
                    include: {
                        defaultRetryPolicy: true,
                    },
                },
                retryPolicy: true,
            },
        });
        if (!job) {
            return null;
        }
        const policy = job.retryPolicy || job.queue.defaultRetryPolicy;
        const maxAttempts = policy?.maxAttempts ?? 3;
        if (currentAttempt >= maxAttempts) {
            return null; // Should move to DLQ instead
        }
        const backoffType = policy?.backoffType ?? client_1.BackoffType.CONSTANT;
        const backoffDelay = policy?.backoffDelayMs ?? 5000;
        const maxBackoffDelay = policy?.maxBackoffDelayMs ?? 60000;
        const backoffMultiplier = policy?.backoffMultiplier ?? 2.0;
        let delay = backoffDelay;
        if (backoffType === client_1.BackoffType.LINEAR) {
            delay = currentAttempt * backoffDelay;
        }
        else if (backoffType === client_1.BackoffType.EXPONENTIAL) {
            delay = backoffDelay * Math.pow(backoffMultiplier, currentAttempt - 1);
        }
        delay = Math.min(delay, maxBackoffDelay);
        return { delay, maxAttempts };
    }
}
exports.RetryEngine = RetryEngine;
//# sourceMappingURL=retry.js.map