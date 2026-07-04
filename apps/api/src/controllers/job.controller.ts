import { Request, Response, NextFunction } from 'express';
import { CreateJobUseCase } from '../usecases/job/create-job.usecase.js';
import { GetJobUseCase } from '../usecases/job/get-job.usecase.js';
import { ListJobsUseCase } from '../usecases/job/list-jobs.usecase.js';
import { UpdateJobUseCase } from '../usecases/job/update-job.usecase.js';
import { DeleteJobUseCase } from '../usecases/job/delete-job.usecase.js';
import { RetryJobUseCase } from '../usecases/job/retry-job.usecase.js';
import { CancelJobUseCase } from '../usecases/job/cancel-job.usecase.js';
import { GetJobHistoryUseCase } from '../usecases/job/get-job-history.usecase.js';
import { JobMapper } from '../mappers/job.mapper.js';
import { AuthenticationError } from '../utils/errors.js';
import {
  CreateJobSchema,
  UpdateJobSchema,
  JobQuerySchema,
  JobIdParamSchema,
} from 'contracts';
import { JobStatus } from '@prisma/client';

export class JobController {
  constructor(
    private readonly createJobUseCase: CreateJobUseCase,
    private readonly getJobUseCase: GetJobUseCase,
    private readonly listJobsUseCase: ListJobsUseCase,
    private readonly updateJobUseCase: UpdateJobUseCase,
    private readonly deleteJobUseCase: DeleteJobUseCase,
    private readonly retryJobUseCase: RetryJobUseCase,
    private readonly cancelJobUseCase: CancelJobUseCase,
    private readonly getJobHistoryUseCase: GetJobHistoryUseCase,
  ) {}

  public createJob = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { queueId } = req.params;
      const body = CreateJobSchema.parse(req.body);

      const job = await this.createJobUseCase.execute({
        queueId,
        userId,
        name: body.name,
        description: body.description,
        payload: body.payload,
        priority: body.priority,
        delay: body.delay,
        idempotencyKey: body.idempotencyKey,
        tags: body.tags,
        retryPolicyId: body.retryPolicyId,
        metadata: body.metadata,
      });

      res.status(201).json({
        success: true,
        data: JobMapper.toDTO(job),
      });
    } catch (error) {
      next(error);
    }
  };

  public listJobs = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { queueId } = req.params;

      // Extract and parse tags if supplied in query as comma-separated or array
      let queryTags: string[] | undefined;
      if (req.query.tags) {
        if (Array.isArray(req.query.tags)) {
          queryTags = req.query.tags.map(String);
        } else {
          queryTags = String(req.query.tags).split(',').map((t) => t.trim());
        }
      }

      const parsedQuery = JobQuerySchema.parse({
        page: req.query.page,
        limit: req.query.limit,
        search: req.query.search,
        status: req.query.status,
        batchId: req.query.batchId,
        sortBy: req.query.sortBy,
        sortOrder: req.query.sortOrder,
      });

      const result = await this.listJobsUseCase.execute({
        queueId,
        userId,
        page: parsedQuery.page,
        limit: parsedQuery.limit,
        search: parsedQuery.search,
        status: parsedQuery.status as JobStatus | undefined,
        batchId: parsedQuery.batchId,
        tags: queryTags,
        sortBy: parsedQuery.sortBy,
        sortOrder: parsedQuery.sortOrder,
      });

      res.status(200).json({
        success: true,
        data: {
          items: result.items.map((j) => JobMapper.toDTO(j)),
          total: result.total,
          page: parsedQuery.page,
          limit: parsedQuery.limit,
          totalPages: Math.ceil(result.total / parsedQuery.limit),
        },
      });
    } catch (error) {
      next(error);
    }
  };

  public getJob = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { jobId } = JobIdParamSchema.parse(req.params);

      const job = await this.getJobUseCase.execute({
        jobId,
        userId,
      });

      res.status(200).json({
        success: true,
        data: JobMapper.toDetailDTO(job),
      });
    } catch (error) {
      next(error);
    }
  };

  public updateJob = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { jobId } = JobIdParamSchema.parse(req.params);
      const body = UpdateJobSchema.parse(req.body);

      const job = await this.updateJobUseCase.execute({
        jobId,
        userId,
        priority: body.priority,
        tags: body.tags,
        metadata: body.metadata,
      });

      res.status(200).json({
        success: true,
        data: JobMapper.toDTO(job),
      });
    } catch (error) {
      next(error);
    }
  };

  public deleteJob = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { jobId } = JobIdParamSchema.parse(req.params);

      await this.deleteJobUseCase.execute({
        jobId,
        userId,
      });

      res.status(200).json({
        success: true,
        data: {},
      });
    } catch (error) {
      next(error);
    }
  };

  public retryJob = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { jobId } = JobIdParamSchema.parse(req.params);

      const job = await this.retryJobUseCase.execute({
        jobId,
        userId,
      });

      res.status(200).json({
        success: true,
        data: JobMapper.toDTO(job),
      });
    } catch (error) {
      next(error);
    }
  };

  public cancelJob = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { jobId } = JobIdParamSchema.parse(req.params);

      const job = await this.cancelJobUseCase.execute({
        jobId,
        userId,
      });

      res.status(200).json({
        success: true,
        data: JobMapper.toDTO(job),
      });
    } catch (error) {
      next(error);
    }
  };

  public getJobHistory = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { jobId } = JobIdParamSchema.parse(req.params);

      const history = await this.getJobHistoryUseCase.execute({
        jobId,
        userId,
      });

      res.status(200).json({
        success: true,
        data: history.map((h) => ({
          id: h.id,
          jobId: h.jobId,
          workerId: h.workerId,
          attempt: h.attempt,
          startedAt: h.startedAt,
          finishedAt: h.finishedAt,
          status: h.status,
          error: h.error,
          logs: h.logs.map((l) => JobMapper.toLogDTO(l)),
        })),
      });
    } catch (error) {
      next(error);
    }
  };
}
