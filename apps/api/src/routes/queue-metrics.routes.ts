import { Router } from 'express';
import { QueueMetricsController } from '../controllers/queue-metrics.controller.js';
import { createRequireAuth } from '../middleware/require-auth.js';
import { JWTService } from '../services/jwt.service.js';

export function createQueueMetricsRouter(
  metricsController: QueueMetricsController,
  jwtService: JWTService,
): Router {
  const router = Router();
  const requireAuth = createRequireAuth(jwtService);

  // GET /queues/:queueId/metrics (Get Queue Metrics)
  router.get(
    '/queues/:queueId/metrics',
    requireAuth,
    metricsController.getQueueMetrics,
  );

  return router;
}
