"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeadLetterService = void 0;
const database_1 = require("database");
class DeadLetterService {
    async moveToDeadLetter(jobId, error, attemptCount, workerId) {
        const now = new Date();
        const richReason = JSON.stringify({
            message: error.message,
            stack: error.stack || 'No stack trace available',
            attemptCount,
            workerId,
            timestamp: now.toISOString(),
        });
        await database_1.prisma.$transaction([
            database_1.prisma.deadLetterQueue.create({
                data: {
                    jobId,
                    reason: richReason,
                    movedAt: now,
                },
            }),
            database_1.prisma.job.update({
                where: { id: jobId },
                data: {
                    status: 'DEAD_LETTER',
                    leaseExpiresAt: null,
                    lastWorkerId: workerId,
                },
            }),
        ]);
    }
}
exports.DeadLetterService = DeadLetterService;
//# sourceMappingURL=dlq.js.map