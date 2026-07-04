import { CronSchedule } from '@prisma/client';
import { CronScheduleDTO } from 'contracts';

export class CronScheduleMapper {
  public static toDTO(schedule: CronSchedule): CronScheduleDTO {
    return {
      id: schedule.id,
      projectId: schedule.projectId,
      queueId: schedule.queueId,
      name: schedule.name,
      cronExpression: schedule.cronExpression,
      nextRunAt: schedule.nextRunAt,
      payload: schedule.payload,
      createdAt: schedule.createdAt,
      updatedAt: schedule.updatedAt,
    };
  }
}
