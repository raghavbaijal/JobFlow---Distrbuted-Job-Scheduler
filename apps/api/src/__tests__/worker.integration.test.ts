import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { JWTService } from '../services/jwt.service.js';
import { ListWorkersUseCase } from '../usecases/worker/list-workers.usecase.js';
import { GetWorkerUseCase } from '../usecases/worker/get-worker.usecase.js';
import { GetWorkerJobsUseCase } from '../usecases/worker/get-worker-jobs.usecase.js';
import { PauseWorkerUseCase } from '../usecases/worker/pause-worker.usecase.js';
import { ResumeWorkerUseCase } from '../usecases/worker/resume-worker.usecase.js';
import { WorkerController } from '../controllers/worker.controller.js';
import { RecoveryUseCase } from '../usecases/worker/recovery.usecase.js';
import { WorkerRegistry } from 'worker/src/registry.js';
import { JobClaimer } from 'worker/src/claim.js';
import { RetryEngine } from 'worker/src/retry.js';
import { DeadLetterService } from 'worker/src/dlq.js';
import { ExecutionService } from 'worker/src/execution.js';
import type { IWorkerRepository } from '../repositories/worker.repository.js';
import type { IProjectRepository, ProjectWithMetrics } from '../repositories/project.repository.js';
import type { IMembershipRepository } from '../repositories/membership.repository.js';
import type { RouterContainer } from '../routes/index.js';
import { Role, WorkerStatus, JobStatus, Worker, Membership, Job, BackoffType, Prisma } from '@prisma/client';
import { prisma } from 'database';

const testSecret = 'supersecretjwtkeyslongerthan16characters';
const testRefreshSecret = 'supersecretrefreshkeyslongerthan16characters';

const orgId = '00000000-0000-0000-0000-000000000001';
const projectId = '00000000-0000-0000-0000-000000000002';
const queueId = '00000000-0000-0000-0000-000000000003';
const workerId = '00000000-0000-0000-0000-000000000004';
const jobId = '00000000-0000-0000-0000-000000000005';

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

const mockWorker: Worker = {
  id: workerId,
  projectId,
  name: 'test-worker-1',
  ipAddress: '127.0.0.1',
  status: WorkerStatus.ACTIVE,
  lastHeartbeatAt: new Date('2026-07-04T00:00:00Z'),
  createdAt: new Date('2026-07-04T00:00:00Z'),
  updatedAt: new Date('2026-07-04T00:00:00Z'),
};


const mockJob: Job = {
  id: jobId,
  projectId,
  queueId,
  batchId: null,
  retryPolicyId: null,
  cronScheduleId: null,
  name: 'success',
  description: 'A mock successful job',
  idempotencyKey: null,
  priority: 10,
  payload: { run: true },
  delay: 0,
  status: JobStatus.QUEUED,
  runAt: new Date('2026-07-04T00:00:00Z'),
  leaseExpiresAt: null,
  lastWorkerId: null,
  metadata: null,
  tags: [],
  version: 1,
  createdAt: new Date(),
  updatedAt: new Date(),
};

interface MockRepos {
  workerRepo: IWorkerRepository;
  projectRepo: IProjectRepository;
  membershipRepo: IMembershipRepository;
}

function buildMockRepos(): MockRepos {
  return {
    workerRepo: {
      register: vi.fn(),
      updateHeartbeat: vi.fn(),
      updateStatus: vi.fn(),
      findById: vi.fn(),
      findAll: vi.fn(),
      findActiveJobsByWorkerId: vi.fn(),
      delete: vi.fn(),
    } as unknown as IWorkerRepository,
    projectRepo: {
      findById: vi.fn(),
    } as unknown as IProjectRepository,
    membershipRepo: {
      findByUserAndOrg: vi.fn(),
    } as unknown as IMembershipRepository,
  };
}

function buildApp(repos: MockRepos) {
  const jwtService = new JWTService({
    jwtSecret: testSecret,
    jwtExpiresIn: '15m',
    refreshSecret: testRefreshSecret,
    refreshExpiresIn: '7d',
  });

  const listWorkersUseCase = new ListWorkersUseCase(repos.workerRepo, repos.projectRepo, repos.membershipRepo);
  const getWorkerUseCase = new GetWorkerUseCase(repos.workerRepo, repos.projectRepo, repos.membershipRepo);
  const getWorkerJobsUseCase = new GetWorkerJobsUseCase(repos.workerRepo, repos.projectRepo, repos.membershipRepo);
  const pauseWorkerUseCase = new PauseWorkerUseCase(repos.workerRepo, repos.projectRepo, repos.membershipRepo);
  const resumeWorkerUseCase = new ResumeWorkerUseCase(repos.workerRepo, repos.projectRepo, repos.membershipRepo);

  const workerController = new WorkerController(
    listWorkersUseCase,
    getWorkerUseCase,
    getWorkerJobsUseCase,
    pauseWorkerUseCase,
    resumeWorkerUseCase,
  );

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
    jobController: {
      createJob: vi.fn(),
      listJobs: vi.fn(),
      getJob: vi.fn(),
      updateJob: vi.fn(),
      deleteJob: vi.fn(),
      retryJob: vi.fn(),
      cancelJob: vi.fn(),
      getJobHistory: vi.fn(),
    } as unknown as RouterContainer['jobController'],
    batchController: {
      createBatch: vi.fn(),
    } as unknown as RouterContainer['batchController'],
    scheduleController: {
      scheduleJob: vi.fn(),
      createRecurringJob: vi.fn(),
    } as unknown as RouterContainer['scheduleController'],
    workerController,
    jwtService,
  };

  const app = createApp(container);
  return { app, jwtService };
}

describe('Worker Engine Verification', () => {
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

  // ─── 1. HTTP API Monitoring Tests ──────────────────────────────────────────
  describe('HTTP Monitoring API', () => {
    it('GET /workers lists registered workers successfully', async () => {
      const { app, jwtService } = buildApp(repos);
      const token = getAccessToken(jwtService, Role.OWNER);

      vi.spyOn(repos.projectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(repos.membershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId: 'user-123',
        role: Role.OWNER,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);
      vi.spyOn(repos.workerRepo, 'findAll').mockResolvedValue({ items: [mockWorker], total: 1 });

      const res = await request(app)
        .get(`/workers?projectId=${projectId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].id).toBe(workerId);
    });

    it('GET /workers/:id returns worker details', async () => {
      const { app, jwtService } = buildApp(repos);
      const token = getAccessToken(jwtService, Role.OWNER);

      vi.spyOn(repos.workerRepo, 'findById').mockResolvedValue(mockWorker);
      vi.spyOn(repos.projectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(repos.membershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId: 'user-123',
        role: Role.OWNER,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);

      const res = await request(app)
        .get(`/workers/${workerId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(workerId);
    });

    it('POST /workers/:id/pause updates worker status to INACTIVE', async () => {
      const { app, jwtService } = buildApp(repos);
      const token = getAccessToken(jwtService, Role.ADMIN);

      vi.spyOn(repos.workerRepo, 'findById').mockResolvedValue(mockWorker);
      vi.spyOn(repos.projectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(repos.membershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId: 'user-123',
        role: Role.ADMIN,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);
      vi.spyOn(repos.workerRepo, 'updateStatus').mockResolvedValue({
        ...mockWorker,
        status: WorkerStatus.INACTIVE,
      });

      const res = await request(app)
        .post(`/workers/${workerId}/pause`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe(WorkerStatus.INACTIVE);
    });
  });

  // ─── 2. Worker Core Components Code-Level Tests ────────────────────────────
  describe('Worker Daemon Code Logic', () => {
    it('WorkerRegistry registers a new worker', async () => {
      const dbWorker = {
        id: 'new-worker-uuid',
        projectId,
        name: 'worker-node-1',
        ipAddress: '192.168.1.100',
        status: WorkerStatus.ACTIVE,
        lastHeartbeatAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.spyOn(prisma.worker, 'create').mockResolvedValue(dbWorker);

      const registry = new WorkerRegistry();
      const id = await registry.register(projectId, 'worker-node-1', '192.168.1.100');

      expect(id).toBe('new-worker-uuid');
      expect(prisma.worker.create).toHaveBeenCalledWith(expect.objectContaining({
        data: expect.objectContaining({
          projectId,
          name: 'worker-node-1',
        }),
      }));
    });

    it('JobClaimer claims jobs atomically using transaction', async () => {
      vi.spyOn(prisma, '$transaction').mockImplementation(async (callback) => {
        const mockTx = {
          $queryRaw: vi.fn().mockResolvedValue([{ id: jobId }]),
          job: {
            updateMany: vi.fn().mockResolvedValue({ count: 1 }),
            findMany: vi.fn().mockResolvedValue([{ ...mockJob, status: JobStatus.RUNNING }]),
          },
        };
        return callback(mockTx as unknown as Prisma.TransactionClient);
      });

      const claimer = new JobClaimer();
      const claimed = await claimer.claim(queueId, workerId, 5, 30);

      expect(claimed).toHaveLength(1);
      expect(claimed[0].status).toBe(JobStatus.RUNNING);
    });

    it('RetryEngine returns next delay based on Exponential Backoff', async () => {
      const mockJobWithExpPolicy = {
        ...mockJob,
        queue: {
          defaultRetryPolicy: null,
        },
        retryPolicy: {
          maxAttempts: 5,
          backoffType: BackoffType.EXPONENTIAL,
          backoffDelayMs: 1000,
          maxBackoffDelayMs: 10000,
          backoffMultiplier: 2.0,
        },
      };

      vi.spyOn(prisma.job, 'findUnique').mockResolvedValue(mockJobWithExpPolicy as unknown as Job);

      const engine = new RetryEngine();
      // attempt 2: delay = 1000 * 2^(2-1) = 2000ms
      const details = await engine.getNextRetryDelay(jobId, 2);

      expect(details).not.toBeNull();
      expect(details!.delay).toBe(2000);
      expect(details!.maxAttempts).toBe(5);
    });

    it('DeadLetterService updates status to DEAD_LETTER and registers DLQ record', async () => {
      vi.spyOn(prisma, '$transaction').mockResolvedValue([] as unknown as never);

      const dlq = new DeadLetterService();
      await dlq.moveToDeadLetter(jobId, new Error('Fatal error'), 3, workerId);

      expect(prisma.$transaction).toHaveBeenCalled();
    });

    it('ExecutionService processes task run and registers completed attempt', async () => {
      vi.spyOn(prisma.jobExecution, 'count').mockResolvedValue(0);
      vi.spyOn(prisma.jobExecution, 'create').mockResolvedValue({ id: 'exec-1' } as unknown as never);
      vi.spyOn(prisma.jobLog, 'create').mockResolvedValue({} as unknown as never);
      vi.spyOn(prisma.jobExecution, 'update').mockResolvedValue({} as unknown as never);
      vi.spyOn(prisma.job, 'update').mockResolvedValue({} as unknown as never);

      const retry = new RetryEngine();
      const dlq = new DeadLetterService();
      const exec = new ExecutionService(retry, dlq);

      await exec.execute(mockJob, workerId);

      expect(prisma.jobExecution.create).toHaveBeenCalled();
      expect(prisma.job.update).toHaveBeenCalledWith(expect.objectContaining({
        where: { id: jobId },
        data: expect.objectContaining({
          status: JobStatus.COMPLETED,
        }),
      }));
    });

    it('RecoveryUseCase reclaims expired job leases', async () => {
      const mockExpiredJob = {
        ...mockJob,
        status: JobStatus.RUNNING,
        leaseExpiresAt: new Date(Date.now() - 5000),
        lastWorkerId: workerId,
        queue: {
          defaultRetryPolicy: {
            maxAttempts: 3,
            backoffType: BackoffType.CONSTANT,
            backoffDelayMs: 2000,
            maxBackoffDelayMs: 20000,
            backoffMultiplier: 2.0,
          },
        },
        retryPolicy: null,
        executions: [
          {
            id: 'exec-expired-1',
            attempt: 1,
            finishedAt: null,
          },
        ],
      };

      vi.spyOn(prisma.worker, 'findMany').mockResolvedValue([]);
      vi.spyOn(prisma.job, 'findMany').mockResolvedValue([mockExpiredJob] as unknown as Job[]);
      vi.spyOn(prisma, '$transaction').mockImplementation(async (callback) => {
        const mockTx = {
          job: {
            findUnique: vi.fn().mockResolvedValue({ status: JobStatus.RUNNING }),
            update: vi.fn().mockResolvedValue({}),
          },
          jobExecution: {
            update: vi.fn().mockResolvedValue({}),
          },
          jobLog: {
            create: vi.fn().mockResolvedValue({}),
          },
        };
        return callback(mockTx as unknown as Prisma.TransactionClient);
      });

      const recovery = new RecoveryUseCase();
      const result = await recovery.execute();

      expect(result.reclaimedJobCount).toBe(1);
    });
  });
});
