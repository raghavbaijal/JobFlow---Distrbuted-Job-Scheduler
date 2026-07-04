import { Request, Response, NextFunction } from 'express';
import { GetQueueMetricsUseCase } from '../usecases/queue/get-queue-metrics.usecase.js';
import { AuthenticationError } from '../utils/errors.js';

export class QueueMetricsController {
  constructor(private readonly getQueueMetricsUseCase: GetQueueMetricsUseCase) {}

  public getQueueMetrics = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { queueId } = req.params;
      const metrics = await this.getQueueMetricsUseCase.execute({ queueId, userId });

      res.status(200).json({
        success: true,
        data: metrics,
      });
    } catch (err) {
      next(err);
    }
  };
}
