"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LeaseService = void 0;
const database_1 = require("database");
class LeaseService {
    leaseRenewInterval = null;
    activeJobs = new Set();
    start(workerId, visibilityTimeoutSec) {
        if (this.leaseRenewInterval) {
            clearInterval(this.leaseRenewInterval);
        }
        // Renew leases at half of visibility timeout
        const intervalMs = Math.max(1000, (visibilityTimeoutSec * 1000) / 2);
        this.leaseRenewInterval = setInterval(async () => {
            if (this.activeJobs.size === 0) {
                return;
            }
            const jobIds = Array.from(this.activeJobs);
            const nextLeaseExpiresAt = new Date(Date.now() + visibilityTimeoutSec * 1000);
            try {
                await database_1.prisma.job.updateMany({
                    where: {
                        id: { in: jobIds },
                        lastWorkerId: workerId,
                        status: 'RUNNING',
                    },
                    data: {
                        leaseExpiresAt: nextLeaseExpiresAt,
                    },
                });
            }
            catch (err) {
                // Keep attempting lease renewal in next interval
            }
        }, intervalMs);
    }
    registerJob(jobId) {
        this.activeJobs.add(jobId);
    }
    deregisterJob(jobId) {
        this.activeJobs.delete(jobId);
    }
    getActiveJobs() {
        return Array.from(this.activeJobs);
    }
    stop() {
        if (this.leaseRenewInterval) {
            clearInterval(this.leaseRenewInterval);
            this.leaseRenewInterval = null;
        }
        this.activeJobs.clear();
    }
}
exports.LeaseService = LeaseService;
//# sourceMappingURL=lease.js.map