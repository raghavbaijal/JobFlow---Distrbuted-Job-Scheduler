import { CronSchedule, Prisma } from '@prisma/client';
import { prisma } from 'database';

export interface ICronScheduleRepository {
  create(data: {
    projectId: string;
    queueId: string;
    name: string;
    cronExpression: string;
    nextRunAt: Date;
    payload: Record<string, unknown> | unknown;
  }): Promise<CronSchedule>;

  findById(id: string): Promise<CronSchedule | null>;

  findByName(projectId: string, name: string): Promise<CronSchedule | null>;

  update(
    id: string,
    data: Partial<{
      cronExpression: string;
      nextRunAt: Date;
      payload: Record<string, unknown> | unknown;
    }>,
  ): Promise<CronSchedule>;

  delete(id: string): Promise<void>;

  findAllByProjectId(projectId: string): Promise<CronSchedule[]>;
}

export class PrismaCronScheduleRepository implements ICronScheduleRepository {
  public async create(data: {
    projectId: string;
    queueId: string;
    name: string;
    cronExpression: string;
    nextRunAt: Date;
    payload: Record<string, unknown> | unknown;
  }): Promise<CronSchedule> {
    return prisma.cronSchedule.create({
      data: {
        projectId: data.projectId,
        queueId: data.queueId,
        name: data.name,
        cronExpression: data.cronExpression,
        nextRunAt: data.nextRunAt,
        payload: (data.payload as Prisma.InputJsonValue) ?? Prisma.DbNull,
      },
    });
  }

  public async findById(id: string): Promise<CronSchedule | null> {
    return prisma.cronSchedule.findUnique({
      where: { id },
    });
  }

  public async findByName(projectId: string, name: string): Promise<CronSchedule | null> {
    return prisma.cronSchedule.findUnique({
      where: {
        projectId_name: {
          projectId,
          name,
        },
      },
    });
  }

  public async update(
    id: string,
    data: Partial<{
      cronExpression: string;
      nextRunAt: Date;
      payload: Record<string, unknown> | unknown;
    }>,
  ): Promise<CronSchedule> {
    const updateData: Prisma.CronScheduleUpdateInput = {};

    if (data.cronExpression !== undefined) {
      updateData.cronExpression = data.cronExpression;
    }
    if (data.nextRunAt !== undefined) {
      updateData.nextRunAt = data.nextRunAt;
    }
    if (data.payload !== undefined) {
      updateData.payload = (data.payload as Prisma.InputJsonValue) ?? Prisma.DbNull;
    }

    return prisma.cronSchedule.update({
      where: { id },
      data: updateData,
    });
  }

  public async delete(id: string): Promise<void> {
    await prisma.cronSchedule.delete({
      where: { id },
    });
  }

  public async findAllByProjectId(projectId: string): Promise<CronSchedule[]> {
    return prisma.cronSchedule.findMany({
      where: { projectId },
      orderBy: { name: 'asc' },
    });
  }
}
