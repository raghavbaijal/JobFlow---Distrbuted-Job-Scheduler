import { Request, Response, NextFunction } from 'express';
import { CreateBatchUseCase } from '../usecases/job/create-batch.usecase.js';
import { JobMapper } from '../mappers/job.mapper.js';
import { AuthenticationError } from '../utils/errors.js';
import { CreateBatchSchema } from 'contracts';

export class BatchController {
  constructor(private readonly createBatchUseCase: CreateBatchUseCase) {}

  public createBatch = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { queueId } = req.params;
      const body = CreateBatchSchema.parse(req.body);

      const result = await this.createBatchUseCase.execute({
        queueId,
        userId,
        name: body.name,
        jobs: body.jobs,
      });

      res.status(201).json({
        success: true,
        data: {
          batchId: result.batchId,
          jobs: result.createdJobs.map((j) => JobMapper.toDTO(j)),
        },
      });
    } catch (error) {
      next(error);
    }
  };
}
