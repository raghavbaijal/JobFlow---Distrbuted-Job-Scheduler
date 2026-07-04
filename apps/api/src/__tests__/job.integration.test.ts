import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { JWTService } from '../services/jwt.service.js';
import { CreateJobUseCase } from '../usecases/job/create-job.usecase.js';
import { GetJobUseCase } from '../usecases/job/get-job.usecase.js';
import { ListJobsUseCase } from '../usecases/job/list-jobs.usecase.js';
import { UpdateJobUseCase } from '../usecases/job/update-job.usecase.js';
import { DeleteJobUseCase } from '../usecases/job/delete-job.usecase.js';
import { RetryJobUseCase } from '../usecases/job/retry-job.usecase.js';
import { CancelJobUseCase } from '../usecases/job/cancel-job.usecase.js';
import { GetJobHistoryUseCase } from '../usecases/job/get-job-history.usecase.js';
import { ScheduleJobUseCase } from '../usecases/job/schedule-job.usecase.js';
import { CreateBatchUseCase } from '../usecases/job/create-batch.usecase.js';
import { CreateRecurringJobUseCase } from '../usecases/job/create-recurring-job.usecase.js';
import { JobController } from '../controllers/job.controller.js';
import { BatchController } from '../controllers/batch.controller.js';
import { ScheduleController } from '../controllers/schedule.controller.js';
import type { IJobRepository } from '../repositories/job.repository.js';
import { IProjectRepository, ProjectWithMetrics } from '../repositories/project.repository.js';
import type { IQueueRepository } from '../repositories/queue.repository.js';
import type { IMembershipRepository } from '../repositories/membership.repository.js';
import type { IRetryPolicyRepository } from '../repositories/retry-policy.repository.js';
import type { ICronScheduleRepository } from '../repositories/cron-schedule.repository.js';
import type { IJobExecutionRepository } from '../repositories/job-execution.repository.js';
import type { IJobLogRepository } from '../repositories/job-log.repository.js';
import type { RouterContainer } from '../routes/index.js';
import { JobStatus, Role, Job, Membership, Queue, QueueState, JobExecution } from '@prisma/client';

const testSecret = 'supersecretjwtkeyslongerthan16characters';
const testRefreshSecret = 'supersecretrefreshkeyslongerthan16characters';

const orgId = '00000000-0000-0000-0000-000000000001';
const projectId = '00000000-0000-0000-0000-000000000002';
const queueId = '00000000-0000-0000-0000-000000000003';
const jobId = '00000000-0000-0000-0000-000000000004';

const mockDbJob: Job = {
  id: jobId,
  projectId,
  queueId,
  batchId: null,
  retryPolicyId: null,
  cronScheduleId: null,
  name: 'send-welcome-email',
  description: 'Sends welcome email on registration',
  idempotencyKey: null,
  priority: 10,
  payload: { userId: 'user-456' },
  delay: 0,
  status: JobStatus.QUEUED,
  runAt: new Date('2026-07-04T00:00:00Z'),
  leaseExpiresAt: null,
  lastWorkerId: null,
  metadata: { locale: 'en' },
  tags: ['marketing'],
  version: 1,
  createdAt: new Date('2026-07-04T00:00:00Z'),
  updatedAt: new Date('2026-07-04T00:00:00Z'),
};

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

const mockQueue: Queue = {
  id: queueId,
  projectId,
  name: 'test-queue',
  description: 'Test Queue',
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

interface MockRepos {
  jobRepo: IJobRepository;
  projectRepo: IProjectRepository;
  queueRepo: IQueueRepository;
  membershipRepo: IMembershipRepository;
  retryPolicyRepo: IRetryPolicyRepository;
  cronScheduleRepo: ICronScheduleRepository;
  jobExecutionRepo: IJobExecutionRepository;
  jobLogRepo: IJobLogRepository;
}

function buildMockRepos(): MockRepos {
  return {
    jobRepo: {
      create: vi.fn(),
      findById: vi.fn(),
      findByIdempotencyKey: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      findAll: vi.fn(),
      createBatch: vi.fn(),
    } as unknown as IJobRepository,
    projectRepo: {
      findById: vi.fn(),
    } as unknown as IProjectRepository,
    queueRepo: {
      findById: vi.fn(),
    } as unknown as IQueueRepository,
    membershipRepo: {
      findByUserAndOrg: vi.fn(),
    } as unknown as IMembershipRepository,
    retryPolicyRepo: {
      findById: vi.fn(),
    } as unknown as IRetryPolicyRepository,
    cronScheduleRepo: {
      create: vi.fn(),
      findByName: vi.fn(),
    } as unknown as ICronScheduleRepository,
    jobExecutionRepo: {
      findByJobId: vi.fn(),
    } as unknown as IJobExecutionRepository,
    jobLogRepo: {
      findByExecutionId: vi.fn(),
    } as unknown as IJobLogRepository,
  };
}

function buildApp(repos: MockRepos) {
  const jwtService = new JWTService({
    jwtSecret: testSecret,
    jwtExpiresIn: '15m',
    refreshSecret: testRefreshSecret,
    refreshExpiresIn: '7d',
  });

  const createJobUseCase = new CreateJobUseCase(repos.jobRepo, repos.projectRepo, repos.queueRepo, repos.membershipRepo, repos.retryPolicyRepo);
  const getJobUseCase = new GetJobUseCase(repos.jobRepo, repos.projectRepo, repos.membershipRepo);
  const listJobsUseCase = new ListJobsUseCase(repos.jobRepo, repos.projectRepo, repos.queueRepo, repos.membershipRepo);
  const updateJobUseCase = new UpdateJobUseCase(repos.jobRepo, repos.projectRepo, repos.membershipRepo);
  const deleteJobUseCase = new DeleteJobUseCase(repos.jobRepo, repos.projectRepo, repos.membershipRepo);
  const retryJobUseCase = new RetryJobUseCase(repos.jobRepo, repos.projectRepo, repos.membershipRepo);
  const cancelJobUseCase = new CancelJobUseCase(repos.jobRepo, repos.projectRepo, repos.membershipRepo);
  const getJobHistoryUseCase = new GetJobHistoryUseCase(repos.jobRepo, repos.projectRepo, repos.membershipRepo, repos.jobExecutionRepo, repos.jobLogRepo);
  const scheduleJobUseCase = new ScheduleJobUseCase(repos.jobRepo, repos.projectRepo, repos.membershipRepo);
  const createBatchUseCase = new CreateBatchUseCase(repos.jobRepo, repos.projectRepo, repos.queueRepo, repos.membershipRepo, repos.retryPolicyRepo);
  const createRecurringJobUseCase = new CreateRecurringJobUseCase(repos.cronScheduleRepo, repos.projectRepo, repos.queueRepo, repos.membershipRepo, repos.jobRepo);

  const jobController = new JobController(
    createJobUseCase,
    getJobUseCase,
    listJobsUseCase,
    updateJobUseCase,
    deleteJobUseCase,
    retryJobUseCase,
    cancelJobUseCase,
    getJobHistoryUseCase,
  );

  const batchController = new BatchController(createBatchUseCase);
  const scheduleController = new ScheduleController(scheduleJobUseCase, createRecurringJobUseCase);

  const container: RouterContainer = {
    healthController: {
      live: vi.fn(),
      ready: vi.fn(),
      health: vi.fn(),
    } as unknown as RouterContainer['healthController'],
    authController: {
      register: vi.fn(),
      login: vi.fn(),
      refresh: vi.fn(),
      logout: vi.fn(),
      logoutAll: vi.fn(),
    } as unknown as RouterContainer['authController'],
    currentUserController: {
      getMe: vi.fn(),
      getSessions: vi.fn(),
    } as unknown as RouterContainer['currentUserController'],
    organizationController: {
      getOrganizations: vi.fn(),
      getOrganizationById: vi.fn(),
      updateOrganization: vi.fn(),
    } as unknown as RouterContainer['organizationController'],
    projectController: {
      createProject: vi.fn(),
      getProject: vi.fn(),
      listProjects: vi.fn(),
      updateProject: vi.fn(),
      deleteProject: vi.fn(),
      archiveProject: vi.fn(),
      restoreProject: vi.fn(),
    } as unknown as RouterContainer['projectController'],
    queueController: {
      createQueue: vi.fn(),
      getQueue: vi.fn(),
      listQueues: vi.fn(),
      updateQueue: vi.fn(),
      deleteQueue: vi.fn(),
      pauseQueue: vi.fn(),
      resumeQueue: vi.fn(),
    } as unknown as RouterContainer['queueController'],
    retryPolicyController: {
      createRetryPolicy: vi.fn(),
      updateRetryPolicy: vi.fn(),
      deleteRetryPolicy: vi.fn(),
    } as unknown as RouterContainer['retryPolicyController'],
    queueMetricsController: {
      getQueueMetrics: vi.fn(),
    } as unknown as RouterContainer['queueMetricsController'],
    jobController,
    batchController,
    scheduleController,
    workerController: {
      listWorkers: vi.fn(),
      getWorker: vi.fn(),
      getWorkerJobs: vi.fn(),
      pauseWorker: vi.fn(),
      resumeWorker: vi.fn(),
    } as unknown as RouterContainer['workerController'],
    jwtService,
  };

  const app = createApp(container);
  return { app, jwtService };
}

describe('Job Management HTTP Integration Tests', () => {
  let repos: MockRepos;

  beforeEach(() => {
    repos = buildMockRepos();
  });

  function getAccessToken(jwtService: JWTService, role: Role = Role.OWNER) {
    return jwtService.generateAccessToken({
      userId: 'user-123',
      sessionId: 'sess-123',
      organizationIds: [orgId],
      roles: [role],
      tokenVersion: 1,
    });
  }

  describe('POST /queues/:queueId/jobs', () => {
    it('successfully creates immediate job with owner/admin role', async () => {
      const { app, jwtService } = buildApp(repos);
      const token = getAccessToken(jwtService, Role.OWNER);

      vi.spyOn(repos.queueRepo, 'findById').mockResolvedValue(mockQueue);
      vi.spyOn(repos.projectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(repos.membershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId: 'user-123',
        role: Role.OWNER,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);
      vi.spyOn(repos.jobRepo, 'create').mockResolvedValue(mockDbJob);

      const res = await request(app)
        .post(`/queues/${queueId}/jobs`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'send-welcome-email',
          payload: { userId: 'user-456' },
          priority: 10,
          delay: 0,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe(jobId);
    });

    it('returns 400 Bad Request on invalid priority', async () => {
      const { app, jwtService } = buildApp(repos);
      const token = getAccessToken(jwtService, Role.OWNER);

      const res = await request(app)
        .post(`/queues/${queueId}/jobs`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'send-welcome-email',
          payload: {},
          priority: 250,
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /jobs/:jobId/cancel', () => {
    it('successfully cancels active/queued job', async () => {
      const { app, jwtService } = buildApp(repos);
      const token = getAccessToken(jwtService, Role.ADMIN);

      vi.spyOn(repos.jobRepo, 'findById').mockResolvedValue({ ...mockDbJob, executions: [] } as unknown as (Job & { executions: JobExecution[] }));
      vi.spyOn(repos.projectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(repos.membershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId: 'user-123',
        role: Role.ADMIN,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);
      vi.spyOn(repos.jobRepo, 'update').mockResolvedValue({ ...mockDbJob, status: JobStatus.CANCELLED });

      const res = await request(app)
        .post(`/jobs/${jobId}/cancel`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe(JobStatus.CANCELLED);
    });
  });

  describe('POST /jobs/:jobId/retry', () => {
    it('retries failed/cancelled job', async () => {
      const { app, jwtService } = buildApp(repos);
      const token = getAccessToken(jwtService, Role.ADMIN);

      vi.spyOn(repos.jobRepo, 'findById').mockResolvedValue({ ...mockDbJob, status: JobStatus.FAILED, executions: [] } as unknown as (Job & { executions: JobExecution[] }));
      vi.spyOn(repos.projectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(repos.membershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId: 'user-123',
        role: Role.ADMIN,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);
      vi.spyOn(repos.jobRepo, 'update').mockResolvedValue({ ...mockDbJob, status: JobStatus.QUEUED });

      const res = await request(app)
        .post(`/jobs/${jobId}/retry`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe(JobStatus.QUEUED);
    });
  });
});
