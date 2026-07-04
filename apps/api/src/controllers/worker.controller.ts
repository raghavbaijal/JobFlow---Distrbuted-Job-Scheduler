import { Request, Response, NextFunction } from 'express';
import { ListWorkersUseCase } from '../usecases/worker/list-workers.usecase.js';
import { GetWorkerUseCase } from '../usecases/worker/get-worker.usecase.js';
import { GetWorkerJobsUseCase } from '../usecases/worker/get-worker-jobs.usecase.js';
import { PauseWorkerUseCase } from '../usecases/worker/pause-worker.usecase.js';
import { ResumeWorkerUseCase } from '../usecases/worker/resume-worker.usecase.js';
import { WorkerQuerySchema } from 'contracts';
import { AuthenticationError } from '../utils/errors.js';

export class WorkerController {
  constructor(
    private readonly listWorkersUseCase: ListWorkersUseCase,
    private readonly getWorkerUseCase: GetWorkerUseCase,
    private readonly getWorkerJobsUseCase: GetWorkerJobsUseCase,
    private readonly pauseWorkerUseCase: PauseWorkerUseCase,
    private readonly resumeWorkerUseCase: ResumeWorkerUseCase,
  ) {}

  public listWorkers = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const query = WorkerQuerySchema.parse(req.query);
      const projectId = query.projectId || req.query.projectId as string;
      if (!projectId) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'projectId is required in query params',
          },
        });
        return;
      }

      const result = await this.listWorkersUseCase.execute({
        projectId,
        userId,
        page: query.page,
        limit: query.limit,
        status: query.status,
      });

      const itemsWithMetrics = result.items.map((worker) => {
        const now = Date.now();
        const lastHeartbeat = new Date(worker.lastHeartbeatAt).getTime();
        const created = new Date(worker.createdAt).getTime();

        return {
          id: worker.id,
          projectId: worker.projectId,
          name: worker.name,
          ipAddress: worker.ipAddress,
          status: worker.status,
          lastHeartbeatAt: worker.lastHeartbeatAt,
          createdAt: worker.createdAt,
          updatedAt: worker.updatedAt,
          heartbeatAgeSec: Math.max(0, Math.floor((now - lastHeartbeat) / 1000)),
          uptimeSec: Math.max(0, Math.floor((now - created) / 1000)),
        };
      });

      res.status(200).json({
        success: true,
        data: itemsWithMetrics,
        meta: {
          page: query.page,
          limit: query.limit,
          total: result.total,
        },
      });
    } catch (err) {
      next(err);
    }
  };

  public getWorker = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { id } = req.params;
      const worker = await this.getWorkerUseCase.execute({ workerId: id, userId });

      const now = Date.now();
      const lastHeartbeat = new Date(worker.lastHeartbeatAt).getTime();
      const created = new Date(worker.createdAt).getTime();

      res.status(200).json({
        success: true,
        data: {
          id: worker.id,
          projectId: worker.projectId,
          name: worker.name,
          ipAddress: worker.ipAddress,
          status: worker.status,
          lastHeartbeatAt: worker.lastHeartbeatAt,
          createdAt: worker.createdAt,
          updatedAt: worker.updatedAt,
          heartbeatAgeSec: Math.max(0, Math.floor((now - lastHeartbeat) / 1000)),
          uptimeSec: Math.max(0, Math.floor((now - created) / 1000)),
        },
      });
    } catch (err) {
      next(err);
    }
  };

  public getWorkerJobs = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { id } = req.params;
      const jobs = await this.getWorkerJobsUseCase.execute({ workerId: id, userId });

      res.status(200).json({
        success: true,
        data: jobs.map((job) => ({
          id: job.id,
          queueId: job.queueId,
          name: job.name,
          priority: job.priority,
          status: job.status,
          runAt: job.runAt,
          leaseExpiresAt: job.leaseExpiresAt,
        })),
      });
    } catch (err) {
      next(err);
    }
  };

  public pauseWorker = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { id } = req.params;
      const worker = await this.pauseWorkerUseCase.execute({ workerId: id, userId });

      res.status(200).json({
        success: true,
        data: {
          id: worker.id,
          status: worker.status,
          updatedAt: worker.updatedAt,
        },
      });
    } catch (err) {
      next(err);
    }
  };

  public resumeWorker = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { id } = req.params;
      const worker = await this.resumeWorkerUseCase.execute({ workerId: id, userId });

      res.status(200).json({
        success: true,
        data: {
          id: worker.id,
          status: worker.status,
          updatedAt: worker.updatedAt,
        },
      });
    } catch (err) {
      next(err);
    }
  };
}
