"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.HeartbeatService = void 0;
const database_1 = require("database");
const os_1 = __importDefault(require("os"));
class HeartbeatService {
    heartbeatInterval = null;
    lastCpuTimes = this.getSystemCpuTimes();
    start(workerId, intervalMs, getActiveJobsCount, onStaleOrPaused) {
        if (this.heartbeatInterval) {
            clearInterval(this.heartbeatInterval);
        }
        this.heartbeatInterval = setInterval(async () => {
            try {
                // Validate worker still exists and is not paused
                const worker = await database_1.prisma.worker.findUnique({
                    where: { id: workerId },
                    select: { status: true },
                });
                if (!worker || worker.status === 'INACTIVE') {
                    if (onStaleOrPaused) {
                        onStaleOrPaused();
                    }
                    return;
                }
                const start = Date.now();
                const cpuUsage = this.calculateCpuUsage();
                const memoryUsage = process.memoryUsage().heapUsed;
                const activeJobs = getActiveJobsCount();
                // Update lastHeartbeatAt
                await database_1.prisma.worker.update({
                    where: { id: workerId },
                    data: {
                        lastHeartbeatAt: new Date(),
                    },
                });
                const latencyMs = Date.now() - start;
                // Log heartbeat history metrics
                await database_1.prisma.workerHeartbeat.create({
                    data: {
                        workerId,
                        cpuUsage,
                        memoryUsage,
                        activeJobs,
                        metadata: {
                            latencyMs,
                            loadAvg: os_1.default.loadavg(),
                            freeMem: os_1.default.freemem(),
                            totalMem: os_1.default.totalmem(),
                        },
                        heartbeatAt: new Date(),
                    },
                });
            }
            catch (err) {
                // Keep heartbeat alive despite temporary DB latency
            }
        }, intervalMs);
    }
    stop() {
        if (this.heartbeatInterval) {
            clearInterval(this.heartbeatInterval);
            this.heartbeatInterval = null;
        }
    }
    getSystemCpuTimes() {
        const cpus = os_1.default.cpus();
        let user = 0;
        let nice = 0;
        let sys = 0;
        let idle = 0;
        let irq = 0;
        for (const cpu of cpus) {
            user += cpu.times.user;
            nice += cpu.times.nice;
            sys += cpu.times.sys;
            idle += cpu.times.idle;
            irq += cpu.times.irq;
        }
        return { user, nice, sys, idle, irq, total: user + nice + sys + idle + irq };
    }
    calculateCpuUsage() {
        const current = this.getSystemCpuTimes();
        const diffIdle = current.idle - this.lastCpuTimes.idle;
        const diffTotal = current.total - this.lastCpuTimes.total;
        this.lastCpuTimes = current;
        return diffTotal > 0 ? ((diffTotal - diffIdle) / diffTotal) * 100 : 0;
    }
}
exports.HeartbeatService = HeartbeatService;
//# sourceMappingURL=heartbeat.js.map