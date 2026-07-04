import { prisma } from 'database';
import { WorkerStatus } from '@prisma/client';

export class WorkerRegistry {
  public async register(projectId: string, name: string, ipAddress: string): Promise<string> {
    const worker = await prisma.worker.create({
      data: {
        projectId,
        name,
        ipAddress,
        status: WorkerStatus.ACTIVE,
        lastHeartbeatAt: new Date(),
      },
    });
    return worker.id;
  }

  public async deregister(workerId: string): Promise<void> {
    try {
      await prisma.worker.update({
        where: { id: workerId },
        data: {
          status: WorkerStatus.INACTIVE,
        },
      });
    } catch (err) {
      // Ignore if worker already deleted
    }
  }

  public async updateStatus(workerId: string, status: WorkerStatus): Promise<void> {
    await prisma.worker.update({
      where: { id: workerId },
      data: { status },
    });
  }
}
