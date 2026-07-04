import { Request, Response, NextFunction } from 'express';
import { ScheduleJobUseCase } from '../usecases/job/schedule-job.usecase.js';
import { CreateRecurringJobUseCase } from '../usecases/job/create-recurring-job.usecase.js';
import { JobMapper } from '../mappers/job.mapper.js';
import { CronScheduleMapper } from '../mappers/cron-schedule.mapper.js';
import { AuthenticationError } from '../utils/errors.js';
import { ScheduleJobSchema, CreateRecurringJobSchema, JobIdParamSchema } from 'contracts';

export class ScheduleController {
  constructor(
    private readonly scheduleJobUseCase: ScheduleJobUseCase,
    private readonly createRecurringJobUseCase: CreateRecurringJobUseCase,
  ) {}

  public scheduleJob = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { jobId } = JobIdParamSchema.parse(req.params);
      const body = ScheduleJobSchema.parse(req.body);

      const job = await this.scheduleJobUseCase.execute({
        jobId,
        userId,
        runAt: body.runAt,
      });

      res.status(200).json({
        success: true,
        data: JobMapper.toDTO(job),
      });
    } catch (error) {
      next(error);
    }
  };

  public createRecurringJob = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { queueId } = req.params;
      const body = CreateRecurringJobSchema.parse(req.body);

      const schedule = await this.createRecurringJobUseCase.execute({
        queueId,
        userId,
        name: body.name,
        cronExpression: body.cronExpression,
        payload: body.payload,
      });

      res.status(201).json({
        success: true,
        data: CronScheduleMapper.toDTO(schedule),
      });
    } catch (error) {
      next(error);
    }
  };
}
