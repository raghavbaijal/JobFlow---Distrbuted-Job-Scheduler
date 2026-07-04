import { prisma } from 'database';
import os from 'os';

export class HeartbeatService {
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private lastCpuTimes = this.getSystemCpuTimes();

  public start(
    workerId: string,
    intervalMs: number,
    getActiveJobsCount: () => number,
    onStaleOrPaused?: () => void,
  ): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }

    this.heartbeatInterval = setInterval(async () => {
      try {
        // Validate worker still exists and is not paused
        const worker = await prisma.worker.findUnique({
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
        await prisma.worker.update({
          where: { id: workerId },
          data: {
            lastHeartbeatAt: new Date(),
          },
        });

        const latencyMs = Date.now() - start;

        // Log heartbeat history metrics
        await prisma.workerHeartbeat.create({
          data: {
            workerId,
            cpuUsage,
            memoryUsage,
            activeJobs,
            metadata: {
              latencyMs,
              loadAvg: os.loadavg(),
              freeMem: os.freemem(),
              totalMem: os.totalmem(),
            },
            heartbeatAt: new Date(),
          },
        });
      } catch (err) {
        // Keep heartbeat alive despite temporary DB latency
      }
    }, intervalMs);
  }

  public stop(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  private getSystemCpuTimes() {
    const cpus = os.cpus();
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

  private calculateCpuUsage(): number {
    const current = this.getSystemCpuTimes();
    const diffIdle = current.idle - this.lastCpuTimes.idle;
    const diffTotal = current.total - this.lastCpuTimes.total;
    this.lastCpuTimes = current;

    return diffTotal > 0 ? ((diffTotal - diffIdle) / diffTotal) * 100 : 0;
  }
}
