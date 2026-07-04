import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { JWTService } from '../services/jwt.service.js';
import { CreateQueueUseCase } from '../usecases/queue/create-queue.usecase.js';
import { GetQueueUseCase } from '../usecases/queue/get-queue.usecase.js';
import { ListQueuesUseCase } from '../usecases/queue/list-queues.usecase.js';
import { UpdateQueueUseCase } from '../usecases/queue/update-queue.usecase.js';
import { DeleteQueueUseCase } from '../usecases/queue/delete-queue.usecase.js';
import { PauseQueueUseCase } from '../usecases/queue/pause-queue.usecase.js';
import { ResumeQueueUseCase } from '../usecases/queue/resume-queue.usecase.js';
import { GetQueueMetricsUseCase } from '../usecases/queue/get-queue-metrics.usecase.js';
import { QueueController } from '../controllers/queue.controller.js';
import { QueueMetricsController } from '../controllers/queue-metrics.controller.js';
import { CreateRetryPolicyUseCase } from '../usecases/retry-policy/create-retry-policy.usecase.js';
import { UpdateRetryPolicyUseCase } from '../usecases/retry-policy/update-retry-policy.usecase.js';
import { DeleteRetryPolicyUseCase } from '../usecases/retry-policy/delete-retry-policy.usecase.js';
import { RetryPolicyController } from '../controllers/retry-policy.controller.js';
import type { IQueueRepository } from '../repositories/queue.repository.js';
import { IProjectRepository, ProjectWithMetrics } from '../repositories/project.repository.js';
import type { IMembershipRepository } from '../repositories/membership.repository.js';
import type { IRetryPolicyRepository } from '../repositories/retry-policy.repository.js';
import type { IQueueMetricsRepository } from '../repositories/queue-metrics.repository.js';
import type { RouterContainer } from '../routes/index.js';
import { QueueState, Role, Queue, Membership } from '@prisma/client';
import { QueueMetricsDTO } from 'contracts';

const testSecret = 'supersecretjwtkeyslongerthan16characters';
const testRefreshSecret = 'supersecretrefreshkeyslongerthan16characters';

const orgId = 'org-12300000-0000-0000-0000-000000000000';
const projectId = 'proj-12300000-0000-0000-0000-000000000000';
const queueId = 'que-12300000-0000-0000-0000-000000000000';

const mockDbQueue: Queue = {
  id: queueId,
  projectId,
  name: 'email-sending',
  description: 'Transactional email queue',
  concurrencyLimit: 15,
  priority: 5,
  maxRetries: 3,
  visibilityTimeout: 60,
  pollingInterval: 500,
  isDefault: true,
  metadata: { priorityTier: 'high' },
  isPaused: false,
  state: QueueState.ACTIVE,
  defaultRetryPolicyId: null,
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
  queueCount: 0,
  jobCount: 0,
  activeWorkerCount: 0,
};

const mockMetrics: QueueMetricsDTO = {
  queueId,
  queuedJobs: 25,
  scheduledJobs: 2,
  runningJobs: 4,
  completedJobs: 1500,
  failedJobs: 12,
  retriedJobs: 5,
  deadLetterJobs: 3,
  workerCount: 3,
  averageExecutionTime: 235,
  throughput: 0.45,
  lastProcessedAt: new Date('2026-07-04T06:00:00Z'),
};

interface MockRepos {
  queueRepo: IQueueRepository;
  projectRepo: IProjectRepository;
  membershipRepo: IMembershipRepository;
  retryPolicyRepo: IRetryPolicyRepository;
  metricsRepo: IQueueMetricsRepository;
}

function buildMockRepos(): MockRepos {
  return {
    queueRepo: {
      create: vi.fn(),
      findById: vi.fn(),
      findByName: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      findAll: vi.fn(),
      claimNextJobs: vi.fn(),
      incrementRunningCount: vi.fn(),
      decrementRunningCount: vi.fn(),
      updateQueueState: vi.fn(),
    } as unknown as IQueueRepository,
    projectRepo: {
      findById: vi.fn(),
    } as unknown as IProjectRepository,
    membershipRepo: {
      findByUserAndOrg: vi.fn(),
    } as unknown as IMembershipRepository,
    retryPolicyRepo: {
      findById: vi.fn(),
      findByName: vi.fn(),
      create: vi.fn(),
    } as unknown as IRetryPolicyRepository,
    metricsRepo: {
      getMetrics: vi.fn(),
    } as unknown as IQueueMetricsRepository,
  };
}

function buildApp(repos: MockRepos) {
  const jwtService = new JWTService({
    jwtSecret: testSecret,
    jwtExpiresIn: '15m',
    refreshSecret: testRefreshSecret,
    refreshExpiresIn: '7d',
  });

  const createQueueUseCase = new CreateQueueUseCase(repos.queueRepo, repos.projectRepo, repos.membershipRepo, repos.retryPolicyRepo);
  const getQueueUseCase = new GetQueueUseCase(repos.queueRepo, repos.projectRepo, repos.membershipRepo);
  const listQueuesUseCase = new ListQueuesUseCase(repos.queueRepo, repos.projectRepo, repos.membershipRepo);
  const updateQueueUseCase = new UpdateQueueUseCase(repos.queueRepo, repos.projectRepo, repos.membershipRepo, repos.retryPolicyRepo);
  const deleteQueueUseCase = new DeleteQueueUseCase(repos.queueRepo, repos.projectRepo, repos.membershipRepo);
  const pauseQueueUseCase = new PauseQueueUseCase(repos.queueRepo, repos.projectRepo, repos.membershipRepo);
  const resumeQueueUseCase = new ResumeQueueUseCase(repos.queueRepo, repos.projectRepo, repos.membershipRepo);

  const getQueueMetricsUseCase = new GetQueueMetricsUseCase(repos.metricsRepo, repos.queueRepo, repos.projectRepo, repos.membershipRepo);

  const createRetryPolicyUseCase = new CreateRetryPolicyUseCase(repos.retryPolicyRepo, repos.projectRepo, repos.membershipRepo);
  const updateRetryPolicyUseCase = new UpdateRetryPolicyUseCase(repos.retryPolicyRepo, repos.projectRepo, repos.membershipRepo);
  const deleteRetryPolicyUseCase = new DeleteRetryPolicyUseCase(repos.retryPolicyRepo, repos.projectRepo, repos.membershipRepo);

  const queueController = new QueueController(
    createQueueUseCase,
    getQueueUseCase,
    listQueuesUseCase,
    updateQueueUseCase,
    deleteQueueUseCase,
    pauseQueueUseCase,
    resumeQueueUseCase,
  );

  const retryPolicyController = new RetryPolicyController(
    createRetryPolicyUseCase,
    updateRetryPolicyUseCase,
    deleteRetryPolicyUseCase,
  );

  const queueMetricsController = new QueueMetricsController(getQueueMetricsUseCase);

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
    queueController,
    retryPolicyController,
    queueMetricsController,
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

describe('Queue Management HTTP Integration Tests', () => {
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

  describe('POST /projects/:projectId/queues', () => {
    it('successfully creates queue with owner role', async () => {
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
      vi.spyOn(repos.queueRepo, 'findByName').mockResolvedValue(null);
      vi.spyOn(repos.queueRepo, 'create').mockResolvedValue(mockDbQueue);

      const res = await request(app)
        .post(`/projects/${projectId}/queues`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'email-sending',
          concurrencyLimit: 15,
          priority: 5,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe(queueId);
      expect(res.body.data.concurrencyLimit).toBe(15);
    });

    it('returns 400 Bad Request on invalid priority configuration', async () => {
      const { app, jwtService } = buildApp(repos);
      const token = getAccessToken(jwtService, Role.OWNER);

      const res = await request(app)
        .post(`/projects/${projectId}/queues`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'email-sending',
          priority: 150,
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('returns 403 Forbidden if user has MEMBER role', async () => {
      const { app, jwtService } = buildApp(repos);
      const token = getAccessToken(jwtService, Role.MEMBER);

      vi.spyOn(repos.projectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(repos.membershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId: 'user-123',
        role: Role.MEMBER,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);

      const res = await request(app)
        .post(`/projects/${projectId}/queues`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'email-sending',
        });

      expect(res.status).toBe(403);
    });
  });

  describe('POST /queues/:queueId/pause', () => {
    it('successfully pauses the queue', async () => {
      const { app, jwtService } = buildApp(repos);
      const token = getAccessToken(jwtService, Role.ADMIN);

      vi.spyOn(repos.queueRepo, 'findById').mockResolvedValue(mockDbQueue);
      vi.spyOn(repos.projectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(repos.membershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId: 'user-123',
        role: Role.ADMIN,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);
      vi.spyOn(repos.queueRepo, 'update').mockResolvedValue({ ...mockDbQueue, state: QueueState.PAUSED });

      const res = await request(app)
        .post(`/queues/${queueId}/pause`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.state).toBe(QueueState.PAUSED);
    });
  });

  describe('GET /queues/:queueId/metrics', () => {
    it('successfully retrieves computed queue metrics', async () => {
      const { app, jwtService } = buildApp(repos);
      const token = getAccessToken(jwtService, Role.MEMBER);

      vi.spyOn(repos.queueRepo, 'findById').mockResolvedValue(mockDbQueue);
      vi.spyOn(repos.projectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(repos.membershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId: 'user-123',
        role: Role.MEMBER,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);
      vi.spyOn(repos.metricsRepo, 'getMetrics').mockResolvedValue(mockMetrics);

      const res = await request(app)
        .get(`/queues/${queueId}/metrics`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.queuedJobs).toBe(25);
      expect(res.body.data.throughput).toBe(0.45);
    });
  });

  describe('DELETE /queues/:queueId', () => {
    it('returns 403 Forbidden for deletion if user is ADMIN (only OWNER allowed)', async () => {
      const { app, jwtService } = buildApp(repos);
      const token = getAccessToken(jwtService, Role.ADMIN);

      vi.spyOn(repos.queueRepo, 'findById').mockResolvedValue(mockDbQueue);
      vi.spyOn(repos.projectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(repos.membershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId: 'user-123',
        role: Role.ADMIN,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);

      const res = await request(app)
        .delete(`/queues/${queueId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(403);
    });
  });
});
