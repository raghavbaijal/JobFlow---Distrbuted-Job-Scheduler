import { Router } from 'express';
import { WorkerController } from '../controllers/worker.controller.js';
import { createRequireAuth } from '../middleware/require-auth.js';
import { JWTService } from '../services/jwt.service.js';

export function createWorkerRouter(
  workerController: WorkerController,
  jwtService: JWTService,
): Router {
  const router = Router();
  const requireAuth = createRequireAuth(jwtService);

  // GET /workers
  router.get(
    '/workers',
    requireAuth,
    workerController.listWorkers,
  );

  // GET /workers/:id
  router.get(
    '/workers/:id',
    requireAuth,
    workerController.getWorker,
  );

  // GET /workers/:id/jobs
  router.get(
    '/workers/:id/jobs',
    requireAuth,
    workerController.getWorkerJobs,
  );

  // POST /workers/:id/pause
  router.post(
    '/workers/:id/pause',
    requireAuth,
    workerController.pauseWorker,
  );

  // POST /workers/:id/resume
  router.post(
    '/workers/:id/resume',
    requireAuth,
    workerController.resumeWorker,
  );

  return router;
}
