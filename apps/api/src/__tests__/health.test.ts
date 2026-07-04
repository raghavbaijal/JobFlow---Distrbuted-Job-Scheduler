import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { DatabaseHealthService } from '../services/db-health.js';
import { HealthController } from '../controllers/health.js';
import type { RouterContainer } from '../routes/index.js';

// ─── Test helpers ──────────────────────────────────────────────────────────

const dummyAuthController = {
  register: () => {},
  login: () => {},
  refresh: () => {},
  logout: () => {},
  logoutAll: () => {},
} as unknown as RouterContainer['authController'];

const dummyCurrentUserController = {
  getMe: () => {},
  getSessions: () => {},
} as unknown as RouterContainer['currentUserController'];

const dummyOrganizationController = {
  getOrganizations: () => {},
  getOrganizationById: () => {},
  updateOrganization: () => {},
} as unknown as RouterContainer['organizationController'];

const dummyProjectController = {
  createProject: () => {},
  getProject: () => {},
  listProjects: () => {},
  updateProject: () => {},
  deleteProject: () => {},
  archiveProject: () => {},
  restoreProject: () => {},
} as unknown as RouterContainer['projectController'];

const dummyQueueController = {
  createQueue: vi.fn(),
  getQueue: vi.fn(),
  listQueues: vi.fn(),
  updateQueue: vi.fn(),
  deleteQueue: vi.fn(),
  pauseQueue: vi.fn(),
  resumeQueue: vi.fn(),
} as unknown as RouterContainer['queueController'];

const dummyRetryPolicyController = {
  createRetryPolicy: vi.fn(),
  updateRetryPolicy: vi.fn(),
  deleteRetryPolicy: vi.fn(),
} as unknown as RouterContainer['retryPolicyController'];

const dummyQueueMetricsController = {
  getQueueMetrics: vi.fn(),
} as unknown as RouterContainer['queueMetricsController'];

const dummyJobController = {
  createJob: vi.fn(),
  listJobs: vi.fn(),
  getJob: vi.fn(),
  updateJob: vi.fn(),
  deleteJob: vi.fn(),
  retryJob: vi.fn(),
  cancelJob: vi.fn(),
  getJobHistory: vi.fn(),
} as unknown as RouterContainer['jobController'];

const dummyBatchController = {
  createBatch: vi.fn(),
} as unknown as RouterContainer['batchController'];

const dummyScheduleController = {
  scheduleJob: vi.fn(),
  createRecurringJob: vi.fn(),
} as unknown as RouterContainer['scheduleController'];

const dummyWorkerController = {
  listWorkers: vi.fn(),
  getWorker: vi.fn(),
  getWorkerJobs: vi.fn(),
  pauseWorker: vi.fn(),
  resumeWorker: vi.fn(),
} as unknown as RouterContainer['workerController'];

const dummyJwtService = {
  verifyAccessToken: vi.fn(),
} as unknown as RouterContainer['jwtService'];

function buildContainer(healthController: HealthController): RouterContainer {
  return {
    healthController,
    authController: dummyAuthController,
    currentUserController: dummyCurrentUserController,
    organizationController: dummyOrganizationController,
    projectController: dummyProjectController,
    queueController: dummyQueueController,
    retryPolicyController: dummyRetryPolicyController,
    queueMetricsController: dummyQueueMetricsController,
    jobController: dummyJobController,
    batchController: dummyBatchController,
    scheduleController: dummyScheduleController,
    workerController: dummyWorkerController,
    jwtService: dummyJwtService,
  };
}

// ─── Tests ─────────────────────────────────────────────────────────────────

describe('Health Diagnostic Endpoints', () => {
  it('should return 200 status on GET /live', async () => {
    const mockDbHealthService = {
      getHealthMetrics: vi.fn().mockResolvedValue({ connected: true, latencyMs: 1.2, status: 'UP' }),
    } as unknown as DatabaseHealthService;

    const healthController = new HealthController(mockDbHealthService);
    const app = createApp(buildContainer(healthController));

    const res = await request(app).get('/live');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('UP');
    expect(res.body.timestamp).toBeDefined();
  });

  it('should return 200 status on GET /ready if database is active', async () => {
    const mockDbHealthService = {
      getHealthMetrics: vi.fn().mockResolvedValue({ connected: true, latencyMs: 1.2, status: 'UP' }),
    } as unknown as DatabaseHealthService;

    const healthController = new HealthController(mockDbHealthService);
    const app = createApp(buildContainer(healthController));

    const res = await request(app).get('/ready');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('UP');
  });

  it('should return 503 status on GET /ready if database is inactive', async () => {
    const mockDbHealthService = {
      getHealthMetrics: vi.fn().mockResolvedValue({ connected: false, latencyMs: -1, status: 'DOWN' }),
    } as unknown as DatabaseHealthService;

    const healthController = new HealthController(mockDbHealthService);
    const app = createApp(buildContainer(healthController));

    const res = await request(app).get('/ready');
    expect(res.status).toBe(503);
    expect(res.body.status).toBe('DOWN');
  });

  it('should return 200 detailed telemetry diagnostic report on GET /health', async () => {
    const mockDbHealthService = {
      getHealthMetrics: vi.fn().mockResolvedValue({ connected: true, latencyMs: 1.2, status: 'UP' }),
    } as unknown as DatabaseHealthService;

    const healthController = new HealthController(mockDbHealthService);
    const app = createApp(buildContainer(healthController));

    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('UP');
    expect(res.body.apiVersion).toBe('1.0.0');
    expect(res.body.nodeVersion).toBeDefined();
    expect(res.body.database.connected).toBe(true);
  });
});
