import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CreateJobUseCase } from '../usecases/job/create-job.usecase.js';
import { ScheduleJobUseCase } from '../usecases/job/schedule-job.usecase.js';
import { CreateBatchUseCase } from '../usecases/job/create-batch.usecase.js';
import { CreateRecurringJobUseCase } from '../usecases/job/create-recurring-job.usecase.js';
import { CancelJobUseCase } from '../usecases/job/cancel-job.usecase.js';
import { RetryJobUseCase } from '../usecases/job/retry-job.usecase.js';
import { DeleteJobUseCase } from '../usecases/job/delete-job.usecase.js';
import { GetJobUseCase } from '../usecases/job/get-job.usecase.js';
import { ListJobsUseCase } from '../usecases/job/list-jobs.usecase.js';
import { GetJobHistoryUseCase } from '../usecases/job/get-job-history.usecase.js';
import { UpdateJobUseCase } from '../usecases/job/update-job.usecase.js';
import type { IJobRepository } from '../repositories/job.repository.js';
import { IProjectRepository, ProjectWithMetrics } from '../repositories/project.repository.js';
import type { IQueueRepository } from '../repositories/queue.repository.js';
import type { IMembershipRepository } from '../repositories/membership.repository.js';
import type { IRetryPolicyRepository } from '../repositories/retry-policy.repository.js';
import type { ICronScheduleRepository } from '../repositories/cron-schedule.repository.js';
import type { IJobExecutionRepository } from '../repositories/job-execution.repository.js';
import type { IJobLogRepository } from '../repositories/job-log.repository.js';
import { NotFoundError, AuthorizationError, ValidationError } from '../utils/errors.js';
import { Role, JobStatus, QueueState, Job, Membership, CronSchedule, JobExecution } from '@prisma/client';

describe('Job Management Use Cases', () => {
  let mockJobRepo: IJobRepository;
  let mockProjectRepo: IProjectRepository;
  let mockQueueRepo: IQueueRepository;
  let mockMembershipRepo: IMembershipRepository;
  let mockRetryPolicyRepo: IRetryPolicyRepository;
  let mockCronScheduleRepo: ICronScheduleRepository;
  let mockJobExecutionRepo: IJobExecutionRepository;
  let mockJobLogRepo: IJobLogRepository;

  const projectId = 'proj-123';
  const orgId = 'org-123';
  const userId = 'user-123';
  const queueId = 'queue-123';
  const jobId = 'job-123';

  const mockProject: ProjectWithMetrics = {
    id: projectId,
    organizationId: orgId,
    name: 'Test Project',
    slug: 'test-project',
    description: null,
    status: 'ACTIVE',
    metadata: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
    queueCount: 1,
    jobCount: 5,
    activeWorkerCount: 0,
  };

  const mockQueue = {
    id: queueId,
    projectId,
    name: 'test-queue',
    description: 'Test Queue Description',
    concurrencyLimit: 10,
    priority: 0,
    maxRetries: 3,
    visibilityTimeout: 30,
    pollingInterval: 1000,
    isDefault: false,
    metadata: null,
    isPaused: false,
    state: QueueState.ACTIVE,
    defaultRetryPolicyId: null,
    version: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockJob: Job = {
    id: jobId,
    projectId,
    queueId,
    batchId: null,
    retryPolicyId: null,
    cronScheduleId: null,
    name: 'send-welcome-email',
    description: 'Sends email to new signups',
    idempotencyKey: null,
    priority: 0,
    payload: { userId: 'user-456' },
    delay: 0,
    status: JobStatus.QUEUED,
    runAt: new Date(),
    leaseExpiresAt: null,
    lastWorkerId: null,
    metadata: null,
    tags: ['email'],
    version: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockMembership: Membership = {
    id: 'mem-123',
    organizationId: orgId,
    userId,
    role: Role.ADMIN,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    mockJobRepo = {
      create: vi.fn(),
      findById: vi.fn(),
      findByIdempotencyKey: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      findAll: vi.fn(),
      createBatch: vi.fn(),
    } as unknown as IJobRepository;

    mockProjectRepo = {
      findById: vi.fn(),
    } as unknown as IProjectRepository;

    mockQueueRepo = {
      findById: vi.fn(),
    } as unknown as IQueueRepository;

    mockMembershipRepo = {
      findByUserAndOrg: vi.fn(),
    } as unknown as IMembershipRepository;

    mockRetryPolicyRepo = {
      findById: vi.fn(),
    } as unknown as IRetryPolicyRepository;

    mockCronScheduleRepo = {
      create: vi.fn(),
      findByName: vi.fn(),
    } as unknown as ICronScheduleRepository;

    mockJobExecutionRepo = {
      findByJobId: vi.fn(),
    } as unknown as IJobExecutionRepository;

    mockJobLogRepo = {
      findByExecutionId: vi.fn(),
    } as unknown as IJobLogRepository;
  });

  describe('CreateJobUseCase', () => {
    it('successfully creates immediate job with QUEUED status when delay = 0', async () => {
      vi.spyOn(mockQueueRepo, 'findById').mockResolvedValue(mockQueue);
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);
      vi.spyOn(mockJobRepo, 'create').mockResolvedValue(mockJob);

      const useCase = new CreateJobUseCase(mockJobRepo, mockProjectRepo, mockQueueRepo, mockMembershipRepo, mockRetryPolicyRepo);
      const result = await useCase.execute({
        queueId,
        userId,
        name: 'send-welcome-email',
        payload: { userId: 'user-456' },
        priority: 0,
        delay: 0,
      });

      expect(result.status).toBe(JobStatus.QUEUED);
      expect(mockJobRepo.create).toHaveBeenCalledWith(expect.objectContaining({
        status: JobStatus.QUEUED,
        delay: 0,
      }));
    });

    it('successfully creates delayed job with SCHEDULED status when delay > 0', async () => {
      vi.spyOn(mockQueueRepo, 'findById').mockResolvedValue(mockQueue);
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);
      vi.spyOn(mockJobRepo, 'create').mockResolvedValue({ ...mockJob, status: JobStatus.SCHEDULED, delay: 5000 });

      const useCase = new CreateJobUseCase(mockJobRepo, mockProjectRepo, mockQueueRepo, mockMembershipRepo, mockRetryPolicyRepo);
      const result = await useCase.execute({
        queueId,
        userId,
        name: 'send-welcome-email',
        payload: { userId: 'user-456' },
        priority: 0,
        delay: 5000,
      });

      expect(result.status).toBe(JobStatus.SCHEDULED);
      expect(mockJobRepo.create).toHaveBeenCalledWith(expect.objectContaining({
        status: JobStatus.SCHEDULED,
        delay: 5000,
      }));
    });

    it('enforces idempotency key duplication prevention', async () => {
      const mockIdempotentJob = { ...mockJob, idempotencyKey: 'key-123' };
      vi.spyOn(mockQueueRepo, 'findById').mockResolvedValue(mockQueue);
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);
      vi.spyOn(mockJobRepo, 'findByIdempotencyKey').mockResolvedValue(mockIdempotentJob);

      const useCase = new CreateJobUseCase(mockJobRepo, mockProjectRepo, mockQueueRepo, mockMembershipRepo, mockRetryPolicyRepo);
      const result = await useCase.execute({
        queueId,
        userId,
        name: 'send-welcome-email',
        payload: { userId: 'user-456' },
        priority: 0,
        delay: 0,
        idempotencyKey: 'key-123',
      });

      expect(result).toEqual(mockIdempotentJob);
      expect(mockJobRepo.create).not.toHaveBeenCalled();
    });

    it('throws AuthorizationError if user is only MEMBER', async () => {
      vi.spyOn(mockQueueRepo, 'findById').mockResolvedValue(mockQueue);
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId,
        role: Role.MEMBER,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);

      const useCase = new CreateJobUseCase(mockJobRepo, mockProjectRepo, mockQueueRepo, mockMembershipRepo, mockRetryPolicyRepo);

      await expect(
        useCase.execute({
          queueId,
          userId,
          name: 'send-welcome-email',
          payload: {},
          priority: 0,
          delay: 0,
        }),
      ).rejects.toThrow(AuthorizationError);
    });
  });

  describe('ScheduleJobUseCase', () => {
    it('schedules an existing job in the future', async () => {
      const futureDate = new Date(Date.now() + 10000);
      vi.spyOn(mockJobRepo, 'findById').mockResolvedValue(mockJob as unknown as (Job & { executions: JobExecution[] }));
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);
      vi.spyOn(mockJobRepo, 'update').mockResolvedValue({ ...mockJob, runAt: futureDate, status: JobStatus.SCHEDULED });

      const useCase = new ScheduleJobUseCase(mockJobRepo, mockProjectRepo, mockMembershipRepo);
      const result = await useCase.execute({
        jobId,
        userId,
        runAt: futureDate,
      });

      expect(result.status).toBe(JobStatus.SCHEDULED);
      expect(result.runAt).toEqual(futureDate);
    });

    it('throws ValidationError if scheduling in the past', async () => {
      const pastDate = new Date(Date.now() - 50000);
      vi.spyOn(mockJobRepo, 'findById').mockResolvedValue(mockJob as unknown as (Job & { executions: JobExecution[] }));
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);

      const useCase = new ScheduleJobUseCase(mockJobRepo, mockProjectRepo, mockMembershipRepo);

      await expect(
        useCase.execute({
          jobId,
          userId,
          runAt: pastDate,
        }),
      ).rejects.toThrow(ValidationError);
    });
  });

  describe('CancelJobUseCase', () => {
    it('sets job status to CANCELLED if currently QUEUED', async () => {
      vi.spyOn(mockJobRepo, 'findById').mockResolvedValue(mockJob as unknown as (Job & { executions: JobExecution[] }));
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);
      vi.spyOn(mockJobRepo, 'update').mockResolvedValue({ ...mockJob, status: JobStatus.CANCELLED });

      const useCase = new CancelJobUseCase(mockJobRepo, mockProjectRepo, mockMembershipRepo);
      const result = await useCase.execute({ jobId, userId });

      expect(result.status).toBe(JobStatus.CANCELLED);
    });

    it('throws ValidationError if job is already COMPLETED', async () => {
      vi.spyOn(mockJobRepo, 'findById').mockResolvedValue({ ...mockJob, status: JobStatus.COMPLETED } as unknown as (Job & { executions: JobExecution[] }));
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);

      const useCase = new CancelJobUseCase(mockJobRepo, mockProjectRepo, mockMembershipRepo);

      await expect(useCase.execute({ jobId, userId })).rejects.toThrow(ValidationError);
    });
  });

  describe('RetryJobUseCase', () => {
    it('sets job status to QUEUED and updates runAt if status was FAILED', async () => {
      vi.spyOn(mockJobRepo, 'findById').mockResolvedValue({ ...mockJob, status: JobStatus.FAILED } as unknown as (Job & { executions: JobExecution[] }));
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);
      vi.spyOn(mockJobRepo, 'update').mockResolvedValue({ ...mockJob, status: JobStatus.QUEUED });

      const useCase = new RetryJobUseCase(mockJobRepo, mockProjectRepo, mockMembershipRepo);
      const result = await useCase.execute({ jobId, userId });

      expect(result.status).toBe(JobStatus.QUEUED);
    });
  });

  describe('CreateRecurringJobUseCase', () => {
    it('successfully creates recurring schedule and first job', async () => {
      const mockSchedule: CronSchedule = {
        id: 'cron-123',
        projectId,
        queueId,
        name: 'nightly-cleanup',
        cronExpression: '0 0 * * *',
        nextRunAt: new Date(),
        payload: {},
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.spyOn(mockQueueRepo, 'findById').mockResolvedValue(mockQueue);
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);
      vi.spyOn(mockCronScheduleRepo, 'findByName').mockResolvedValue(null);
      vi.spyOn(mockCronScheduleRepo, 'create').mockResolvedValue(mockSchedule);
      vi.spyOn(mockJobRepo, 'create').mockResolvedValue(mockJob);

      const useCase = new CreateRecurringJobUseCase(
        mockCronScheduleRepo,
        mockProjectRepo,
        mockQueueRepo,
        mockMembershipRepo,
        mockJobRepo,
      );

      const result = await useCase.execute({
        queueId,
        userId,
        name: 'nightly-cleanup',
        cronExpression: '0 0 * * *',
        payload: {},
      });

      expect(result.name).toBe('nightly-cleanup');
      expect(mockCronScheduleRepo.create).toHaveBeenCalled();
      expect(mockJobRepo.create).toHaveBeenCalled();
    });

    it('throws ValidationError on invalid cron syntax', async () => {
      vi.spyOn(mockQueueRepo, 'findById').mockResolvedValue(mockQueue);
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);

      const useCase = new CreateRecurringJobUseCase(
        mockCronScheduleRepo,
        mockProjectRepo,
        mockQueueRepo,
        mockMembershipRepo,
        mockJobRepo,
      );

      await expect(
        useCase.execute({
          queueId,
          userId,
          name: 'invalid-cron',
          cronExpression: 'invalid cron syntax',
          payload: {},
        }),
      ).rejects.toThrow(ValidationError);
    });
  });

  describe('DeleteJobUseCase', () => {
    it('throws AuthorizationError on delete if user role is ADMIN (OWNER only)', async () => {
      vi.spyOn(mockJobRepo, 'findById').mockResolvedValue(mockJob as unknown as (Job & { executions: JobExecution[] }));
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);

      const useCase = new DeleteJobUseCase(mockJobRepo, mockProjectRepo, mockMembershipRepo);

      await expect(useCase.execute({ jobId, userId })).rejects.toThrow(AuthorizationError);
    });
  });

  describe('GetJobUseCase', () => {
    it('successfully retrieves job with membership check', async () => {
      vi.spyOn(mockJobRepo, 'findById').mockResolvedValue({ ...mockJob, executions: [] } as unknown as (Job & { executions: JobExecution[] }));
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);

      const useCase = new GetJobUseCase(mockJobRepo, mockProjectRepo, mockMembershipRepo);
      const result = await useCase.execute({ jobId, userId });

      expect(result.id).toBe(jobId);
    });

    it('throws NotFoundError if job does not exist', async () => {
      vi.spyOn(mockJobRepo, 'findById').mockResolvedValue(null);

      const useCase = new GetJobUseCase(mockJobRepo, mockProjectRepo, mockMembershipRepo);

      await expect(useCase.execute({ jobId, userId })).rejects.toThrow(NotFoundError);
    });
  });

  describe('ListJobsUseCase', () => {
    it('successfully queries list of jobs', async () => {
      vi.spyOn(mockQueueRepo, 'findById').mockResolvedValue(mockQueue);
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);
      vi.spyOn(mockJobRepo, 'findAll').mockResolvedValue({ items: [mockJob], total: 1 });

      const useCase = new ListJobsUseCase(mockJobRepo, mockProjectRepo, mockQueueRepo, mockMembershipRepo);
      const result = await useCase.execute({
        queueId,
        userId,
        page: 1,
        limit: 10,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      });

      expect(result.items).toHaveLength(1);
      expect(result.total).toBe(1);
    });
  });

  describe('GetJobHistoryUseCase', () => {
    it('returns array of execution attempts with logs', async () => {
      const mockExecution = {
        id: 'exec-123',
        jobId,
        workerId: null,
        attempt: 1,
        startedAt: new Date(),
        finishedAt: null,
        status: JobStatus.RUNNING,
        error: null,
        createdAt: new Date(),
      };

      const mockLog = {
        id: 'log-123',
        jobExecutionId: 'exec-123',
        level: 'info',
        message: 'Started execution',
        timestamp: new Date(),
      };

      vi.spyOn(mockJobRepo, 'findById').mockResolvedValue({ ...mockJob, executions: [] } as unknown as (Job & { executions: JobExecution[] }));
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);
      vi.spyOn(mockJobExecutionRepo, 'findByJobId').mockResolvedValue([mockExecution]);
      vi.spyOn(mockJobLogRepo, 'findByExecutionId').mockResolvedValue([mockLog]);

      const useCase = new GetJobHistoryUseCase(
        mockJobRepo,
        mockProjectRepo,
        mockMembershipRepo,
        mockJobExecutionRepo,
        mockJobLogRepo,
      );

      const result = await useCase.execute({ jobId, userId });

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('exec-123');
      expect(result[0].logs).toHaveLength(1);
      expect(result[0].logs[0].message).toBe('Started execution');
    });
  });

  describe('UpdateJobUseCase', () => {
    it('successfully updates job priority and tags', async () => {
      vi.spyOn(mockJobRepo, 'findById').mockResolvedValue(mockJob as unknown as (Job & { executions: JobExecution[] }));
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);
      vi.spyOn(mockJobRepo, 'update').mockResolvedValue({ ...mockJob, priority: 88 });

      const useCase = new UpdateJobUseCase(mockJobRepo, mockProjectRepo, mockMembershipRepo);
      const result = await useCase.execute({
        jobId,
        userId,
        priority: 88,
      });

      expect(result.priority).toBe(88);
    });
  });

  describe('CreateBatchUseCase', () => {
    it('successfully calls batch creation in repository', async () => {
      vi.spyOn(mockQueueRepo, 'findById').mockResolvedValue(mockQueue);
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);
      vi.spyOn(mockJobRepo, 'createBatch').mockResolvedValue({
        batchId: 'batch-123',
        createdJobs: [mockJob],
      });

      const useCase = new CreateBatchUseCase(
        mockJobRepo,
        mockProjectRepo,
        mockQueueRepo,
        mockMembershipRepo,
        mockRetryPolicyRepo,
      );

      const result = await useCase.execute({
        queueId,
        userId,
        jobs: [
          {
            name: 'job-1',
            priority: 0,
            payload: {},
            delay: 0,
          },
        ],
      });

      expect(result.batchId).toBe('batch-123');
      expect(result.createdJobs).toHaveLength(1);
    });
  });
});
