import { Request, Response, NextFunction } from 'express';
import { CreateQueueUseCase } from '../usecases/queue/create-queue.usecase.js';
import { GetQueueUseCase } from '../usecases/queue/get-queue.usecase.js';
import { ListQueuesUseCase } from '../usecases/queue/list-queues.usecase.js';
import { UpdateQueueUseCase } from '../usecases/queue/update-queue.usecase.js';
import { DeleteQueueUseCase } from '../usecases/queue/delete-queue.usecase.js';
import { PauseQueueUseCase } from '../usecases/queue/pause-queue.usecase.js';
import { ResumeQueueUseCase } from '../usecases/queue/resume-queue.usecase.js';
import { QueueMapper } from '../mappers/queue.mapper.js';
import { AuthenticationError } from '../utils/errors.js';
import { QueueQuery } from 'contracts';
import { QueueState } from '@prisma/client';

export class QueueController {
  constructor(
    private readonly createQueueUseCase: CreateQueueUseCase,
    private readonly getQueueUseCase: GetQueueUseCase,
    private readonly listQueuesUseCase: ListQueuesUseCase,
    private readonly updateQueueUseCase: UpdateQueueUseCase,
    private readonly deleteQueueUseCase: DeleteQueueUseCase,
    private readonly pauseQueueUseCase: PauseQueueUseCase,
    private readonly resumeQueueUseCase: ResumeQueueUseCase,
  ) {}

  public createQueue = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { projectId } = req.params;
      const {
        name,
        description,
        concurrencyLimit,
        priority,
        maxRetries,
        visibilityTimeout,
        pollingInterval,
        isDefault,
        defaultRetryPolicyId,
        metadata,
      } = req.body;

      const queue = await this.createQueueUseCase.execute({
        projectId,
        name,
        description,
        concurrencyLimit,
        priority,
        maxRetries,
        visibilityTimeout,
        pollingInterval,
        isDefault,
        defaultRetryPolicyId,
        metadata,
        userId,
      });

      res.status(201).json({
        success: true,
        data: QueueMapper.toDTO(queue),
      });
    } catch (err) {
      next(err);
    }
  };

  public getQueue = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { queueId } = req.params;
      const queue = await this.getQueueUseCase.execute({ queueId, userId });

      res.status(200).json({
        success: true,
        data: QueueMapper.toDTO(queue),
      });
    } catch (err) {
      next(err);
    }
  };

  public listQueues = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { projectId } = req.params;
      const { page, limit, search, state, sortBy, sortOrder } = req.query as unknown as QueueQuery;

      const result = await this.listQueuesUseCase.execute({
        projectId,
        userId,
        page,
        limit,
        search,
        state: state as QueueState | undefined,
        sortBy,
        sortOrder,
      });

      res.status(200).json({
        success: true,
        data: {
          items: result.items.map((q) => QueueMapper.toDTO(q)),
          total: result.total,
          page: result.page,
          limit: result.limit,
          totalPages: result.totalPages,
        },
      });
    } catch (err) {
      next(err);
    }
  };

  public updateQueue = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { queueId } = req.params;
      const {
        description,
        concurrencyLimit,
        priority,
        maxRetries,
        visibilityTimeout,
        pollingInterval,
        isDefault,
        state,
        defaultRetryPolicyId,
        metadata,
      } = req.body;

      const queue = await this.updateQueueUseCase.execute({
        queueId,
        userId,
        description,
        concurrencyLimit,
        priority,
        maxRetries,
        visibilityTimeout,
        pollingInterval,
        isDefault,
        state,
        defaultRetryPolicyId,
        metadata,
      });

      res.status(200).json({
        success: true,
        data: QueueMapper.toDTO(queue),
      });
    } catch (err) {
      next(err);
    }
  };

  public deleteQueue = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { queueId } = req.params;
      await this.deleteQueueUseCase.execute({ queueId, userId });

      res.status(200).json({
        success: true,
        data: { message: 'Queue deleted successfully' },
      });
    } catch (err) {
      next(err);
    }
  };

  public pauseQueue = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { queueId } = req.params;
      const queue = await this.pauseQueueUseCase.execute({ queueId, userId });

      res.status(200).json({
        success: true,
        data: QueueMapper.toDTO(queue),
      });
    } catch (err) {
      next(err);
    }
  };

  public resumeQueue = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { queueId } = req.params;
      const queue = await this.resumeQueueUseCase.execute({ queueId, userId });

      res.status(200).json({
        success: true,
        data: QueueMapper.toDTO(queue),
      });
    } catch (err) {
      next(err);
    }
  };
}
