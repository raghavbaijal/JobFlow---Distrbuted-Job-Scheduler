import { Router } from 'express';
import { BatchController } from '../controllers/batch.controller.js';
import { createRequireAuth } from '../middleware/require-auth.js';
import { validateBody } from '../middleware/validation.js';
import { JWTService } from '../services/jwt.service.js';
import { CreateBatchSchema } from 'contracts';

export function createBatchRouter(
  batchController: BatchController,
  jwtService: JWTService,
): Router {
  const router = Router();
  const requireAuth = createRequireAuth(jwtService);

  // POST /queues/:queueId/batches (Create Batch of Jobs)
  router.post(
    '/queues/:queueId/batches',
    requireAuth,
    validateBody(CreateBatchSchema),
    batchController.createBatch,
  );

  return router;
}
