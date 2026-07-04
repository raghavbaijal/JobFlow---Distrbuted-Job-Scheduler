"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WorkerRegistry = void 0;
const database_1 = require("database");
const client_1 = require("@prisma/client");
class WorkerRegistry {
    async register(projectId, name, ipAddress) {
        const worker = await database_1.prisma.worker.create({
            data: {
                projectId,
                name,
                ipAddress,
                status: client_1.WorkerStatus.ACTIVE,
                lastHeartbeatAt: new Date(),
            },
        });
        return worker.id;
    }
    async deregister(workerId) {
        try {
            await database_1.prisma.worker.update({
                where: { id: workerId },
                data: {
                    status: client_1.WorkerStatus.INACTIVE,
                },
            });
        }
        catch (err) {
            // Ignore if worker already deleted
        }
    }
    async updateStatus(workerId, status) {
        await database_1.prisma.worker.update({
            where: { id: workerId },
            data: { status },
        });
    }
}
exports.WorkerRegistry = WorkerRegistry;
//# sourceMappingURL=registry.js.map