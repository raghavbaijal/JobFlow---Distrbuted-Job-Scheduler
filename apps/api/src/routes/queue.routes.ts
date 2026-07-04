import { Router } from 'express';
import { QueueController } from '../controllers/queue.controller.js';
import { createRequireAuth } from '../middleware/require-auth.js';
import { validateBody, validateQuery } from '../middleware/validation.js';
import { JWTService } from '../services/jwt.service.js';
import { CreateQueueSchema, UpdateQueueSchema, QueueQuerySchema } from 'contracts';

export function createQueueRouter(
  queueController: QueueController,
  jwtService: JWTService,
): Router {
  const router = Router();
  const requireAuth = createRequireAuth(jwtService);

  // POST /projects/:projectId/queues (Create Queue)
  router.post(
    '/projects/:projectId/queues',
    requireAuth,
    validateBody(CreateQueueSchema),
    queueController.createQueue,
  );

  // GET /projects/:projectId/queues (List Queues)
  router.get(
    '/projects/:projectId/queues',
    requireAuth,
    validateQuery(QueueQuerySchema),
    queueController.listQueues,
  );

  // GET /queues/:queueId (Get Queue Details)
  router.get(
    '/queues/:queueId',
    requireAuth,
    queueController.getQueue,
  );

  // PATCH /queues/:queueId (Update Queue Configuration)
  router.patch(
    '/queues/:queueId',
    requireAuth,
    validateBody(UpdateQueueSchema),
    queueController.updateQueue,
  );

  // DELETE /queues/:queueId (Delete Queue)
  router.delete(
    '/queues/:queueId',
    requireAuth,
    queueController.deleteQueue,
  );

  // POST /queues/:queueId/pause (Pause Queue)
  router.post(
    '/queues/:queueId/pause',
    requireAuth,
    queueController.pauseQueue,
  );

  // POST /queues/:queueId/resume (Resume Queue)
  router.post(
    '/queues/:queueId/resume',
    requireAuth,
    queueController.resumeQueue,
  );

  return router;
}
