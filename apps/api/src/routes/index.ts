import { Router } from 'express';
import { createHealthRouter } from './health.js';
import { createOpenApiRouter } from './openapi.js';
import { createAuthRouter } from './auth.routes.js';
import { createOrganizationRouter } from './organization.routes.js';
import { createProjectRouter } from './project.routes.js';
import { createQueueRouter } from './queue.routes.js';
import { createRetryPolicyRouter } from './retry-policy.routes.js';
import { createQueueMetricsRouter } from './queue-metrics.routes.js';
import { createJobRouter } from './job.routes.js';
import { createBatchRouter } from './batch.routes.js';
import { createScheduleRouter } from './schedule.routes.js';
import { createWorkerRouter } from './worker.routes.js';

import { HealthController } from '../controllers/health.js';
import { AuthController } from '../controllers/auth/auth.controller.js';
import { CurrentUserController } from '../controllers/auth/current-user.controller.js';
import { OrganizationController } from '../controllers/organization.controller.js';
import { ProjectController } from '../controllers/project.controller.js';
import { QueueController } from '../controllers/queue.controller.js';
import { RetryPolicyController } from '../controllers/retry-policy.controller.js';
import { QueueMetricsController } from '../controllers/queue-metrics.controller.js';
import { JobController } from '../controllers/job.controller.js';
import { BatchController } from '../controllers/batch.controller.js';
import { ScheduleController } from '../controllers/schedule.controller.js';
import { WorkerController } from '../controllers/worker.controller.js';
import { JWTService } from '../services/jwt.service.js';

// ─── Container subset for routing ──────────────────────────────────────────

export interface RouterContainer {
  healthController: HealthController;
  authController: AuthController;
  currentUserController: CurrentUserController;
  organizationController: OrganizationController;
  projectController: ProjectController;
  queueController: QueueController;
  retryPolicyController: RetryPolicyController;
  queueMetricsController: QueueMetricsController;
  jobController: JobController;
  batchController: BatchController;
  scheduleController: ScheduleController;
  workerController: WorkerController;
  jwtService: JWTService;
}

// ─── Root router ───────────────────────────────────────────────────────────

/**
 * Root router orchestrator.
 *
 * Mounts all feature routers under their respective prefixes.
 * The container provides all pre-wired controllers and services.
 */
export function createApiRouter(container: RouterContainer): Router {
  const router = Router();

  // Core diagnostics routes (/live, /ready, /health)
  router.use('/', createHealthRouter(container.healthController));

  // API documentation (Swagger UI + OpenAPI spec)
  router.use('/', createOpenApiRouter());

  // Authentication endpoints (/auth/*)
  router.use(
    '/auth',
    createAuthRouter(container.authController, container.currentUserController, container.jwtService),
  );

  // Organization endpoints (/organizations/*)
  router.use(
    '/organizations',
    createOrganizationRouter(container.organizationController, container.jwtService),
  );

  // Project endpoints (/projects/*)
  router.use(
    '/projects',
    createProjectRouter(container.projectController, container.jwtService),
  );

  // Queue endpoints (/projects/:projectId/queues & /queues/:queueId)
  router.use(
    '/',
    createQueueRouter(container.queueController, container.jwtService),
  );

  // Retry Policy endpoints (/projects/:projectId/retry-policies & /retry-policies/:policyId)
  router.use(
    '/',
    createRetryPolicyRouter(container.retryPolicyController, container.jwtService),
  );

  // Queue Metrics endpoints (/queues/:queueId/metrics)
  router.use(
    '/',
    createQueueMetricsRouter(container.queueMetricsController, container.jwtService),
  );

  // Job endpoints (/queues/:queueId/jobs & /jobs/:jobId)
  router.use(
    '/',
    createJobRouter(container.jobController, container.jwtService),
  );

  // Batch endpoints (/queues/:queueId/batches)
  router.use(
    '/',
    createBatchRouter(container.batchController, container.jwtService),
  );

  // Schedule endpoints (/jobs/:jobId/schedule & /queues/:queueId/recurring)
  router.use(
    '/',
    createScheduleRouter(container.scheduleController, container.jwtService),
  );

  // Worker endpoints (/workers/*)
  router.use(
    '/',
    createWorkerRouter(container.workerController, container.jwtService),
  );

  return router;
}
